
import cloudinary from "../config/cloudinary.js";
import fs from "fs/promises";

export const uploadImage = async (req, res) => {
  let uploadedFile;

  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please select an image",
      });
    }

    uploadedFile = req.file.path;

    const result = await cloudinary.uploader.upload(uploadedFile, {
      folder: "gsr-photography",
      resource_type: "image",
    });

    return res.status(201).json({
      success: true,
      message: "Image uploaded successfully",
      image: {
        url: result.secure_url,
        publicId: result.public_id,
      },
    });
  } catch (error) {
    console.error("Image upload error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Image upload failed",
    });
  } finally {
    if (uploadedFile) {
      await fs.unlink(uploadedFile).catch(() => {});
    }
  }
};
