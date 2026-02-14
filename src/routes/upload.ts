import { Router, Request, Response } from 'express';
import { upload, uploadToCloudinary } from '../services/upload';
import { authenticate } from '../middlewares/auth';

const router = Router();

// Upload single image
router.post('/image', authenticate, upload.single('image'), async (req: any, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Upload to Cloudinary
    const imageUrl = await uploadToCloudinary(req.file);

    res.json({
      success: true,
      message: 'Image uploaded successfully',
      imageUrl: imageUrl,
      publicId: req.file.filename,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Upload failed', details: error instanceof Error ? error.message : String(error) });
  }
});

// Error handling middleware for multer
router.use((error: any, req: Request, res: Response, next: any) => {
  console.error('Multer error:', error);
  res.status(500).json({ error: 'Upload failed', details: error.message });
});

export default router;
