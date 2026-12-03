import termsMarkdown from "../Terms & Conditions.md?raw";
import privacyMarkdown from "../Privacy Policy.md?raw";

export { termsMarkdown };
export const termsVersion = termsMarkdown.match(/^Version: (.+)$/m)?.[1] || "";
export const privacyVersion = privacyMarkdown.match(/^Version: (.+)$/m)?.[1] || "";
export const policies = {
  terms: { title: "Terms & Conditions", markdown: termsMarkdown, filename: "Terms & Conditions.md", downloadLabel: "Download terms (.md)" },
  privacy: { title: "Privacy Policy", markdown: privacyMarkdown, filename: "Privacy Policy.md", downloadLabel: "Download privacy policy (.md)" },
};
export type PolicyName = keyof typeof policies;
