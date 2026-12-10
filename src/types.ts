export type Contact = {
  id: string;
  name: string;
  /** Digits only, with country code, e.g. 919876543210. */
  phoneE164: string;
  /** data: URI or file URI of the contact photo. */
  photoUri?: string;
  /** Name as grandma says it, used by voice commands. */
  spokenName: string;
};
