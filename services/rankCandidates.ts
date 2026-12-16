import { getGitHubData } from "./githubService";
import { scoreCandidate } from "./geminiService";

export async function rankCandidates(usernames: string[], jd: string) {
  
  const githubResults = await Promise.all(
    usernames.map(username => getGitHubData(username))
  );

  
    const scored = await Promise.all(
    githubResults.map(async (githubData: any) => {
      const { score, summary } = await scoreCandidate(jd, githubData.login);
      return {
        ...githubData,
        score,
        summary
      };
    })
  );

  return scored.sort((a, b) => b.score - a.score);


}
  
