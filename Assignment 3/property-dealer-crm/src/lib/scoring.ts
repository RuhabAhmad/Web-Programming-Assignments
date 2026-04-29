export function calculateLeadScore(budget: number) {
  if (budget > 20000000) {
    return "High";
  }

  if (budget >= 10000000 && budget <= 20000000) {
    return "Medium";
  }

  return "Low";
}