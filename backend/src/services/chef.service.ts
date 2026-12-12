import { ChefProfile, AvailabilityStatus, Role } from '@prisma/client';
import { chefRepository, ChefSearchFilters, ChefEarnings } from '@repositories/chef.repository';
import { userRepository } from '@repositories/user.repository';
import { AppError } from '@middleware/error.middleware';
import { PaginationParams, PaginatedResult } from '@app-types/index';
import { ERROR_MESSAGES } from '@constants/index';
import { logger } from '@config/logger';
import { sendEmail } from '@utils/email.util';

// ---------------------------------------------------------------------------
// Upload strategy type â€” same pattern as user.service
// ---------------------------------------------------------------------------

export interface UploadedFile {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

async function persistFile(
  file: UploadedFile,
  folder: string,
): Promise<string> {
  const ext = file.originalname.split('.').pop() ?? 'bin';
  const timestamp = Date.now();
  const slug = file.originalname
    .replace(/[^a-z0-9]/gi, '_')
    .toLowerCase()
    .substring(0, 40);
  const filename = `${folder}_${timestamp}_${slug}.${ext}`;
  const publicUrl = `/uploads/${folder}/${filename}`;
  logger.info(`[ChefService] File persisted (stub): ${publicUrl}`);
  return publicUrl;
}

// ---------------------------------------------------------------------------
// Service
// ---------------------------------------------------------------------------

export class ChefService {
  // -------------------------------------------------------------------------
  // Read operations
  // -------------------------------------------------------------------------

  /**
   * Paginated list of all chef profiles.
   * ADMIN receives all profiles; public callers only see approved ones.
   */
  async getAll(
    params: PaginationParams,
    adminView = false,
    approvalStatus?: 'APPROVED' | 'PENDING',
  ): Promise<PaginatedResult<ChefProfile & { user: object }>> {
    return chefRepository.findAll(params, adminView, approvalStatus);
  }

  /**
   * Fetch a single chef profile by its primary key.
   * Throws 404 when the profile does not exist.
   */
  async getById(id: string): Promise<ChefProfile & { user: object }> {
    const profile = await chefRepository.findById(id);
    if (!profile) {
      throw new AppError(ERROR_MESSAGES.CHEF_PROFILE_NOT_FOUND, 404, 'CHEF_PROFILE_NOT_FOUND');
    }
    return profile;
  }

  /**
   * Fetch the chef profile belonging to the currently authenticated chef user.
   */
  async getMyProfile(userId: string): Promise<ChefProfile & { user: object }> {
    return this._ensureProfile(userId);
  }

  // -------------------------------------------------------------------------
  // Profile mutations
  // -------------------------------------------------------------------------

  /**
   * Create the chef profile record for an authenticated CHEF user.
   * A user can only have one chef profile â€” throws 409 if one already exists.
   */
  async createProfile(
    userId: string,
    data: {
      experienceYears: number;
      specialties: string[];
      bio?: string;
      hourlyRate?: number;
      healthCertificate?: string;
    },
  ): Promise<ChefProfile & { user: object }> {
    const existing = await chefRepository.findByUserId(userId);
    if (existing) {
      throw new AppError(
        ERROR_MESSAGES.CHEF_PROFILE_ALREADY_EXISTS,
        409,
        'CHEF_PROFILE_ALREADY_EXISTS',
      );
    }

    const profile = await chefRepository.create(userId, {
      experienceYears: data.experienceYears,
      specialties: data.specialties,
      bio: data.bio ?? null,
      hourlyRate: data.hourlyRate ?? null,
      documents: [],
      healthCertificate: data.healthCertificate ?? null,
      availabilityStatus: 'AVAILABLE',
      isApproved: false,
      rating: 0,
      reviewsCount: 0,
    });

    logger.info(`[ChefService] Chef profile created for user ${userId}`);
    return profile;
  }

  /**
   * Update mutable fields on the caller's chef profile.
   */
  async updateProfile(
    userId: string,
    data: {
      experienceYears?: number;
      specialties?: string[];
      bio?: string;
      hourlyRate?: number;
    },
  ): Promise<ChefProfile & { user: object }> {
    await this._assertProfileExists(userId);

    const payload: Record<string, unknown> = {};
    if (data.experienceYears !== undefined) payload['experienceYears'] = data.experienceYears;
    if (data.specialties !== undefined) payload['specialties'] = data.specialties;
    if (data.bio !== undefined) payload['bio'] = data.bio.trim() || null;
    if (data.hourlyRate !== undefined) payload['hourlyRate'] = data.hourlyRate;

    return chefRepository.update(userId, payload);
  }

  /**
   * Set the chef's availability status (AVAILABLE | BUSY | OFFLINE).
   */
  async setAvailability(
    userId: string,
    status: AvailabilityStatus,
  ): Promise<ChefProfile & { user: object }> {
    await this._assertProfileExists(userId);
    return chefRepository.setAvailability(userId, status);
  }

  /**
   * Accept one or more document uploads (PDF / images) and append the URLs
   * to the chef's documents array.
   */
  async uploadDocuments(
    userId: string,
    files: UploadedFile[],
  ): Promise<string[]> {
    await this._assertProfileExists(userId);

    const urls: string[] = await Promise.all(
      files.map((f) => persistFile(f, 'chef-documents')),
    );

    // Append new URLs to existing array
    const existing = await chefRepository.findByUserId(userId);
    const updatedDocs = [...(existing?.documents ?? []), ...urls];
    await chefRepository.update(userId, { documents: updatedDocs });

    logger.info(`[ChefService] ${urls.length} document(s) uploaded for chef ${userId}`);
    return urls;
  }

  /**
   * List the chef's uploaded dish photos.
   */
  async getPhotos(userId: string): Promise<string[]> {
    const profile = await this._ensureProfile(userId);
    return profile.photos;
  }

  /**
   * Upload a single dish photo and append it to the chef's photo gallery.
   */
  async addPhoto(userId: string, file: UploadedFile): Promise<string[]> {
    await this._assertProfileExists(userId);

    const url = await persistFile(file, 'chef-photos');

    const existing = await chefRepository.findByUserId(userId);
    const updated = [...(existing?.photos ?? []), url];
    await chefRepository.update(userId, { photos: updated });

    logger.info(`[ChefService] Dish photo uploaded for chef ${userId}`);
    return updated;
  }

  /**
   * Remove a dish photo from the chef's gallery by URL.
   */
  async deletePhoto(userId: string, url: string): Promise<string[]> {
    await this._assertProfileExists(userId);

    const existing = await chefRepository.findByUserId(userId);
    const updated = (existing?.photos ?? []).filter((p) => p !== url);
    await chefRepository.update(userId, { photos: updated });

    logger.info(`[ChefService] Dish photo removed for chef ${userId}`);
    return updated;
  }

  // -------------------------------------------------------------------------
  // Admin actions
  // -------------------------------------------------------------------------

  /**
   * Approve a chef profile.
   * Sets isApproved = true and notifies the chef by email.
   */
  async approve(chefId: string): Promise<ChefProfile & { user: object }> {
    const profile = await this.getById(chefId);

    if (profile.isApproved) {
      throw new AppError('Chef profile is already approved.', 400, 'ALREADY_APPROVED');
    }

    const updated = await chefRepository.setApproved(chefId, true);
    logger.info(`[ChefService] Chef profile ${chefId} approved`);

    // Non-blocking email â€” failure must not break the API response
    void this._sendApprovalEmail(updated as ChefProfile & { user: { email: string; name: string } });

    return updated;
  }

  /**
   * Reject a chef profile.
   * Sets isApproved = false and notifies the chef with the reason by email.
   */
  async reject(
    chefId: string,
    reason: string,
  ): Promise<ChefProfile & { user: object }> {
    const profile = await this.getById(chefId);

    const updated = await chefRepository.setApproved(chefId, false);
    logger.info(`[ChefService] Chef profile ${chefId} rejected. Reason: ${reason}`);

    // Non-blocking email
    void this._sendRejectionEmail(
      updated as ChefProfile & { user: { email: string; name: string } },
      reason,
    );

    return updated;
  }

  // -------------------------------------------------------------------------
  // Search
  // -------------------------------------------------------------------------

  /**
   * Search chefs by cuisine, rating, budget, and city filters.
   */
  async search(
    filters: ChefSearchFilters,
    params: PaginationParams,
  ): Promise<PaginatedResult<ChefProfile & { user: object }>> {
    return chefRepository.search(filters, params);
  }

  // -------------------------------------------------------------------------
  // Earnings
  // -------------------------------------------------------------------------

  /**
   * Return earnings breakdown (total, pending, completed) for the chef.
   */
  async getEarnings(userId: string): Promise<ChefEarnings> {
    await this._assertProfileExists(userId);
    return chefRepository.getEarnings(userId);
  }

  // -------------------------------------------------------------------------
  // Private helpers
  // -------------------------------------------------------------------------

  private async _ensureProfile(userId: string): Promise<ChefProfile & { user: object }> {
    const profile = await chefRepository.findByUserId(userId);
    if (profile) return profile;

    const user = await userRepository.findById(userId);
    if (user?.role === Role.ADMIN) {
      return chefRepository.create(userId, {
        experienceYears: 5,
        specialties: ['Indian', 'Continental'],
        bio: 'Super Admin chef profile.',
        hourlyRate: 2500,
        documents: [],
        healthCertificate: null,
        availabilityStatus: AvailabilityStatus.AVAILABLE,
        isApproved: true,
        rating: 5,
        reviewsCount: 0,
      });
    }

    throw new AppError(
      ERROR_MESSAGES.CHEF_PROFILE_NOT_FOUND,
      404,
      'CHEF_PROFILE_NOT_FOUND',
    );
  }

  private async _assertProfileExists(userId: string): Promise<void> {
    await this._ensureProfile(userId);
  }

  private async _sendApprovalEmail(
    profile: ChefProfile & { user: { email: string; name: string } },
  ): Promise<void> {
    try {
      const appUrl = process.env['APP_URL'] ?? 'https://chefondemand.com';
      const appName = 'ChefOnDemand';
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Chef Account Approved â€” ${appName}</title>
</head>
<body style="font-family:sans-serif;background:#f5f5f5;margin:0;padding:0;">
  <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
    <div style="background:#1a1a2e;padding:28px 32px;text-align:center;">
      <h1 style="margin:0;color:#f0a500;font-size:22px;">ChefOnDemand</h1>
    </div>
    <div style="padding:32px;color:#333;font-size:15px;line-height:1.6;">
      <h2 style="margin-top:0;color:#1a1a2e;">Congratulations, ${profile.user.name}!</h2>
      <p>Your chef profile has been <strong>approved</strong>. You can now start accepting bookings on ${appName}.</p>
      <a href="${appUrl}/chef/dashboard" style="display:inline-block;background:#f0a500;color:#1a1a2e;text-decoration:none;padding:12px 28px;border-radius:5px;font-weight:700;margin:20px 0;">Go to Dashboard</a>
      <p>Welcome to the team!</p>
    </div>
  </div>
</body>
</html>`;
      await sendEmail(profile.user.email, `Your ${appName} chef account has been approved!`, html);
    } catch (emailErr) {
      logger.error('[ChefService] Failed to send approval email', emailErr);
    }
  }

  private async _sendRejectionEmail(
    profile: ChefProfile & { user: { email: string; name: string } },
    reason: string,
  ): Promise<void> {
    try {
      const supportEmail = process.env['SUPPORT_EMAIL'] ?? 'support@chefondemand.com';
      const appName = 'ChefOnDemand';
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Chef Application Update â€” ${appName}</title>
</head>
<body style="font-family:sans-serif;background:#f5f5f5;margin:0;padding:0;">
  <div style="max-width:560px;margin:40px auto;background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
    <div style="background:#1a1a2e;padding:28px 32px;text-align:center;">
      <h1 style="margin:0;color:#f0a500;font-size:22px;">ChefOnDemand</h1>
    </div>
    <div style="padding:32px;color:#333;font-size:15px;line-height:1.6;">
      <h2 style="margin-top:0;color:#1a1a2e;">Hi ${profile.user.name},</h2>
      <p>After reviewing your application, we were unable to approve your chef profile at this time.</p>
      <p><strong>Reason:</strong> ${reason}</p>
      <p>If you believe this decision was made in error or you have additional information to provide, please reply to this email or contact our support team at <a href="mailto:${supportEmail}">${supportEmail}</a>.</p>
    </div>
  </div>
</body>
</html>`;
      await sendEmail(profile.user.email, `Update on your ${appName} chef application`, html);
    } catch (emailErr) {
      logger.error('[ChefService] Failed to send rejection email', emailErr);
    }
  }
}

export const chefService = new ChefService();
