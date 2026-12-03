import { z } from "zod";
import { decimalInput, i18nSchema } from "@/schemas/common";
import { SUPPORTED_LANGUAGES } from "@/constants/languages";
import { LABEL_LIMITS, LABEL_PRINT_MODES } from "@/constants/label";
import { IMPLEMENTED_SALE_NOTIFICATION_MODES } from "@/constants/push";
import { ERROR_CODES } from "@/constants/errors";
import { POS_AUTO_LOCK_MAX_MINUTES, POS_AUTO_LOCK_OFF } from "@/constants/posLock";
import { DEFAULT_MARGIN_PERCENT_MAX, DEFAULT_MARGIN_PERCENT_MIN } from "@/constants/report";

// A label dimension in millimetres: a real piece of paper, so it has to be
// positive and can't be absurd.
const labelDimensionMm = z.coerce.number().min(LABEL_LIMITS.minDimensionMm).max(LABEL_LIMITS.maxDimensionMm);
// Margins and gaps may legitimately be 0 (edge-to-edge sticker sheets).
const labelSpacingMm = z.coerce.number().min(0).max(LABEL_LIMITS.maxMarginMm);
const labelGridCount = z.coerce.number().int().min(LABEL_LIMITS.minGridCount).max(LABEL_LIMITS.maxGridCount);

export const updateSettingSchema = z.object({
  storeName: i18nSchema.optional(),
  defaultLanguage: z.enum(SUPPORTED_LANGUAGES).optional(),
  supportedLanguages: z.array(z.enum(SUPPORTED_LANGUAGES)).min(1).optional(),
  currency: z.string().min(1).optional(),
  defaultCountryCode: z.string().min(1).optional(),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
  // --- barcode-label printing (any printer, hence nothing hard-coded) ---
  labelPrintMode: z.enum(LABEL_PRINT_MODES).optional(),
  labelWidthMm: labelDimensionMm.optional(),
  labelHeightMm: labelDimensionMm.optional(),
  // Grid/page fields are only read in A4_GRID mode, but stay editable in
  // either so switching modes doesn't lose the sheet the shop uses.
  labelColumns: labelGridCount.optional(),
  labelRows: labelGridCount.optional(),
  labelPageMarginTopMm: labelSpacingMm.optional(),
  labelPageMarginRightMm: labelSpacingMm.optional(),
  labelPageMarginBottomMm: labelSpacingMm.optional(),
  labelPageMarginLeftMm: labelSpacingMm.optional(),
  labelGapXMm: z.coerce.number().min(0).max(LABEL_LIMITS.maxGapMm).optional(),
  labelGapYMm: z.coerce.number().min(0).max(LABEL_LIMITS.maxGapMm).optional(),
  // --- sale notifications ---
  // Only the modes that are actually implemented may be saved: a mode the
  // sender doesn't understand yet would silently mean "no notifications".
  // Adding one later is an entry in IMPLEMENTED_SALE_NOTIFICATION_MODES plus
  // its branch in the sender — nothing here changes.
  saleNotificationsEnabled: z.boolean().optional(),
  saleNotificationMode: z
    .enum(IMPLEMENTED_SALE_NOTIFICATION_MODES, {
      errorMap: () => ({ message: ERROR_CODES.SETTING_SALE_NOTIFICATION_MODE_UNSUPPORTED }),
    })
    .optional(),
  saleNotificationMinAmount: decimalInput.optional(),
  posAutoLockMinutes: z.coerce.number().int().min(POS_AUTO_LOCK_OFF).max(POS_AUTO_LOCK_MAX_MINUTES).optional(),
  // Not coerced: null switches the estimate off, and coercion would turn it into 0%.
  defaultMarginPercent: z
    .number()
    .min(DEFAULT_MARGIN_PERCENT_MIN)
    .max(DEFAULT_MARGIN_PERCENT_MAX)
    .nullable()
    .optional(),
});
export type UpdateSettingInput = z.infer<typeof updateSettingSchema>;
