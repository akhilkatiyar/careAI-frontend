// export const VALIDATION_LIMITATIONS =
//   'Live lighting, blur, label, and product detection need image processing or a computer-vision service. The current Expo setup exposes the camera and captured image, but not reliable pixel-level analysis.';

export function validateCapturedImage(image) {
  if (!image?.uri) {
    return {valid: false, message: 'No photo was captured. Please try again.'};
  }

  if (image.width && image.height && (image.width < 320 || image.height < 320)) {
    return {valid: false, message: 'The photo is too small. Move closer and try again.'};
  }

  return {valid: true, message: null};
}

export function getCameraValidation({permissionGranted, cameraReady}) {
  if (!permissionGranted) {
    return {
      canCapture: false,
      status: 'Camera permission is required.',
      checks: [{label: 'Camera access', state: 'warning'}],
    };
  }

  if (!cameraReady) {
    return {
      canCapture: false,
      status: 'Starting camera…',
      checks: [{label: 'Camera ready', state: 'warning'}],
    };
  }

  return {
    canCapture: true,
    status: 'Ready to scan',
    checks: [{label: 'Camera ready', state: 'success'}],
  };
}
