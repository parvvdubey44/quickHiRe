import { useState } from "react";
import { rankCandidates } from "../../services/rankCandidates";

function App() {
  const [jd, setJd] = useState("");
  const [githubUrls, setGithubUrls] = useState(["", "", "", "", ""]);
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    console.log("button clicked");

    try {
      setLoading(true);

      const usernames = githubUrls
        .filter(url => url.includes("github.com/")) 
        .map(url => url.split("github.com/")[1])
        .filter(Boolean); 

      console.log("usernames:", usernames);

      const ranked = await rankCandidates(usernames, jd);

      setResults(ranked);
    } catch (err) {
      console.error("ERROR:", err); 
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <textarea
        value={jd}
        onChange={e => setJd(e.target.value)}
        placeholder="Paste JD here"
      />

      {githubUrls.map((url, i) => (
        <input
          key={i}
          value={url}
          onChange={e => {
            const updated = [...githubUrls];
            updated[i] = e.target.value;
            setGithubUrls(updated);
          }}
          placeholder={`GitHub URL ${i + 1}`}
        />
      ))}

      <button type="button" onClick={handleSubmit}>
        Rank Candidates
      </button>

      {loading && <p>Ranking candidates...</p>}

      {results.map((r, i) => (
        <div key={i}>
          <h3>#{i + 1} {r.name}</h3>
          <p>Score: {r.score}</p>
          <p>{r.summary}</p>
        </div>
      ))}
    </div>
  );
}

export default App;