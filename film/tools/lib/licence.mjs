// Which licences may travel with a film that is posted, monetized and handed on together with its sound files.
/** 'free' = no credit needed, 'credit' = must be named, 'own' = you hold the rights, null = do not use */
export function kind(l = '') {
  if (/\bNC\b|non-?commercial|\bND\b|no-?deriv|\bSA\b|share-?alike|sampling/i.test(l)) return null;
  if (/^(CC0|public domain)/i.test(l)) return 'free'; if (/^CC BY\b/i.test(l)) return 'credit'; if (/^(own recording|licensed:)/i.test(l)) return 'own'; return null;
}
export const WHY = `Accepted: "CC0 1.0", "Public domain", "CC BY 4.0" (needs title, creator and source, the credit is added to LICENSES.txt),
"Own recording", or "Licensed: <your agreement>" when you hold a licence that lets you pass the file on.
Not accepted: NC (posting with ads is commercial use), ND (cutting a sound is a derivative), SA (would put the whole film under
the same licence), Sampling+, and "royalty free" without a text: free to download is not the same as free to publish.`;
