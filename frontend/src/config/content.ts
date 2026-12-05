/** Exact wording that must never drift (briefer A.1, E.4, B.3). */
export const TAGLINE = 'Decoding Heart Health Through Data.';

export const DISCLAIMER_FULL =
  'VentrIQ is an academic machine-learning prototype developed for educational and research demonstration purposes. It is not a medical device and does not provide a medical diagnosis. Its predictions must not be used to make treatment or emergency-care decisions. Consult a qualified healthcare professional for medical concerns.';

export const DISCLAIMER_SHORT = 'Educational prototype. Not a medical device or diagnosis.';

export const DATASET_CREDIT = 'Data: UCI Heart Disease (Cleveland), CC BY 4.0.';

export const DATASET_CITATION =
  'Janosi, A., Steinbrunn, W., Pfisterer, M., & Detrano, R. (1989). Heart Disease [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C52P4X';

export const DATASET_URL = 'https://archive.ics.uci.edu/dataset/45/heart+disease';
export const DATASET_DOI = 'https://doi.org/10.24432/C52P4X';

export const LIMITATIONS_STATEMENT =
  'This result comes from a model trained on a small dataset of about 300 patients from one clinic population, collected in the 1980s. It may not apply to other people or populations, and it is not a diagnosis.';

export const SCORE_CAPTION = 'This is the model’s output score, not your chance of having heart disease.';

export const CLASS_WORDING = {
  1: {
    headline: 'Classified as: angiographic heart disease recorded',
    interpretation:
      'The model found this record most similar to dataset records in which angiographic heart disease was recorded.',
    short: 'Angiographic heart disease recorded',
  },
  0: {
    headline: 'Classified as: no angiographic heart disease recorded',
    interpretation:
      'The model found this record most similar to dataset records in which no angiographic heart disease was recorded.',
    short: 'No angiographic heart disease recorded',
  },
} as const;

export const COURSE = 'CS 105 – Machine Learning Final Project';
export const SECTION = 'BSCS 4B';
export const TEAM = [
  'Kia I. Soguilon',
  'Kaye C. Emperado',
  'Jean Pear Aurora Labrador',
  'Jose Mediavilla',
  'Lyanne B. Jover',
  'Kim Tionson',
];
