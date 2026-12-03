import faqMarkdown from "../FAQ.md?raw";

// Accept numbered questions or level-two headings, preserving the file's order.
const questions = [...faqMarkdown.matchAll(/^(?:##[ \t]+|\d+\.[ \t]+)(.+)$/gm)];
if (!questions.length) {
  throw new Error("FAQ.md needs numbered questions or ## question headings.");
}

export const faqs = questions.map((match, index) => {
  const question = match[1].trim();
  const answer = faqMarkdown.slice(
    match.index! + match[0].length,
    questions[index + 1]?.index ?? faqMarkdown.length,
  ).trim();
  if (!question || !answer) {
    throw new Error("Each FAQ.md question needs an answer.");
  }
  return { question, answer };
});
