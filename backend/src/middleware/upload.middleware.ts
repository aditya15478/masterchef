import { Request } from 'express';
import multer, {
  StorageEngine,
  FileFilterCallback,
  Multer,
  memoryStorage,
} from 'multer';
import { AppError } from './error.middleware';

// ---------------------------------------------------------------------------
// Storage — memory-backed so files land in req.file.buffer
// The application layer is responsible for streaming to object storage (S3,
// GCS, Cloudinary, etc.) or writing to disk; keeping buffer handling out of
// the middleware keeps this layer thin and testable.
// ---------------------------------------------------------------------------

const storage: StorageEngine = memoryStorage();

// ---------------------------------------------------------------------------
// MIME-type allow-lists
// ---------------------------------------------------------------------------

const IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

const DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
]);

// ---------------------------------------------------------------------------
// File filter factories
// ---------------------------------------------------------------------------

function imageFileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback,
): void {
  if (IMAGE_MIME_TYPES.has(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new AppError(
        `Invalid file type "${file.mimetype}". Allowed types: JPEG, PNG, WebP.`,
        400,
        'INVALID_FILE_TYPE',
      ),
    );
  }
}

function documentFileFilter(
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback,
): void {
  if (DOCUMENT_MIME_TYPES.has(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new AppError(
        `Invalid file type "${file.mimetype}". Allowed types: PDF, JPEG, PNG.`,
        400,
        'INVALID_FILE_TYPE',
      ),
    );
  }
}

// ---------------------------------------------------------------------------
// MB helper
// ---------------------------------------------------------------------------

const MB = (n: number): number => n * 1024 * 1024;

// ---------------------------------------------------------------------------
// profileImageUpload — single image, 2 MB limit
// ---------------------------------------------------------------------------

/**
 * Accepts a single file under the field name `profileImage`.
 *
 * Limits:
 *   - Max file size: 2 MB
 *   - Allowed MIME types: image/jpeg, image/png, image/webp
 *
 * Stores the file in `req.file.buffer` (memory storage).
 */
const _profileImageMulter: Multer = multer({
  storage,
  limits: {
    fileSize: MB(2),
    files: 1,
  },
  fileFilter: imageFileFilter,
});

export const profileImageUpload = _profileImageMulter.single('profileImage');

// ---------------------------------------------------------------------------
// documentUpload — up to 5 documents, 5 MB each
// ---------------------------------------------------------------------------

/**
 * Accepts up to 5 files under the field name `documents`.
 *
 * Limits:
 *   - Max file size per file: 5 MB
 *   - Max file count: 5
 *   - Allowed MIME types: application/pdf, image/jpeg, image/png
 *
 * Stores files in `req.files` as an array (memory storage).
 */
const _documentMulter: Multer = multer({
  storage,
  limits: {
    fileSize: MB(5),
    files: 5,
  },
  fileFilter: documentFileFilter,
});

export const documentUpload = _documentMulter.array('documents', 5);

// ---------------------------------------------------------------------------
// photoUpload — single dish photo, 3 MB limit
// ---------------------------------------------------------------------------

/**
 * Accepts a single file under the field name `photo`.
 *
 * Limits:
 *   - Max file size: 3 MB
 *   - Allowed MIME types: image/jpeg, image/png, image/webp
 */
const _photoMulter: Multer = multer({
  storage,
  limits: {
    fileSize: MB(3),
    files: 1,
  },
  fileFilter: imageFileFilter,
});

export const photoUpload = _photoMulter.single('photo');
