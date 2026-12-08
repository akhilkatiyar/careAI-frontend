import {scanProductRequest, verifyIngredientsRequest} from './api';

const DEFAULT_DISCLAIMER =
  'Cosmetic suitability information only — not medical diagnosis or treatment.';

export async function analyzeProductPhotos(photos, options = {}) {
  if (!options.token) {
    const error = new Error('Please log in to scan and upload product photos.');
    error.status = 401;
    throw error;
  }

  const ingredientsImage = photos?.ingredientsImage || (photos?.uri ? photos : null);
  const barcodeImage = photos?.barcodeImage || null;

  const response = await scanProductRequest({
    ingredientsImage,
    barcodeImage,
    imageSide: 'back',
    skinType: options.skinType || '',
    routine: options.routine || '',
    sunExposure: options.sunExposure || '',
    age: options.age ?? null,
    barcode: options.barcode || photos?.barcode || '',
    ingredientText: options.ingredientText || '',
    brand: options.brand || '',
    productName: options.productName || '',
    token: options.token,
  });

  if (response?.report) {
    return {
      ...response.report,
      scan: response.scan,
      productImage: ingredientsImage?.uri ?? null,
      barcodeImage: barcodeImage?.uri ?? null,
    };
  }

  if (response?.scan) {
    return {
      productName: response.scan.extracted_product_name || 'Scanned Product',
      brand: response.scan.extracted_brand || '',
      category: response.scan.extracted_category || 'Personal care',
      beneficialIngredients: [],
      cautionIngredients: [],
      summary: response.scan.message,
      scan: response.scan,
      needsVerification: response.scan.status === 'needs_verification',
      needsBackLabel: response.scan.status === 'pending_back_label',
      unclearImage: response.scan.status === 'unclear_image',
      productImage: ingredientsImage?.uri ?? null,
      barcodeImage: barcodeImage?.uri ?? null,
      disclaimer: DEFAULT_DISCLAIMER,
    };
  }

  throw new Error('Unexpected response from scan service.');
}

export const analyzeProductImage = analyzeProductPhotos;

export async function confirmScannedIngredients({
  scanId,
  ingredientList,
  brand,
  productName,
  category,
  userData = {},
  token = null,
  photos = null,
}) {
  if (!token) {
    const error = new Error('Please log in to confirm and analyze ingredients.');
    error.status = 401;
    throw error;
  }

  const response = await verifyIngredientsRequest({
    scanId,
    ingredientList,
    brand,
    productName,
    category,
    skinType: userData.skinType || '',
    routine: userData.routine || '',
    sunExposure: userData.sunExposure || '',
    age: userData.age ?? null,
    token,
  });
  return {
    ...response.report,
    productImage: photos?.ingredientsImage?.uri ?? photos?.uri ?? null,
    barcodeImage: photos?.barcodeImage?.uri ?? null,
  };
}
