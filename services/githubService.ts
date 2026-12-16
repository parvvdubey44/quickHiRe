import axios from "axios";

const headers = {
  Authorization: `token ${import.meta.env.VITE_GITHUB_TOKEN}`,
};


  export async function getGitHubData(username: string) {
    const [userRes, repoRes, eventRes] = await Promise.all([
      axios.get(`https://api.github.com/users/${username}`, { headers }),
      axios.get(`https://api.github.com/users/${username}/repos`, { headers }),
      axios.get(`https://api.github.com/users/${username}/events`, { headers }),
  ]);

    const user = userRes.data;
    const repos = repoRes.data;
    const events = eventRes.data;

    type Repo = {
      language: string | null;
      stargazers_count: number ;
      name: string ;
      html_url: string;
    };

    const langMap: Record<string, number> = {};

    repos.forEach((repo: Repo) => {
      if (repo.language) {
        langMap[repo.language] = ( langMap[repo.language]|| 0) + 1;
      }
    });

    type mostStarred = {
      name: string;
      stars: number;
      url: string;
    }

    const mostStarredRepo: mostStarred ={
      name: "",
      stars: 0,
      url:""
    };

    let stars = 0;
    let maxR = 0;
    let consistencyScore = 0;

    repos.forEach((repo: Repo) => {
      stars += repo.stargazers_count ;
      if(repo.stargazers_count > maxR){
        maxR = repo.stargazers_count
        mostStarredRepo.name = repo.name;
        mostStarredRepo.stars = repo.stargazers_count;
        mostStarredRepo.url = repo.html_url;
    }});

    let create ;
   
    type Event = {
      type: string;
      created_at: string;
    };

    const pushEvent = events.find((e: Event) => e.type === "PushEvent");

    
    const topLanguages = Object.entries(langMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(a => a[0]);


    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const recentPushEvents = events.filter((e: Event) => 
      e.type === "PushEvent" && new Date(e.created_at) > thirtyDaysAgo
    );

    const commitsLast30Days = recentPushEvents.reduce((sum: number, e: any) => 
      sum + (e.payload?.commits?.length || 0), 0
    );

    if (commitsLast30Days > 100) consistencyScore = 90;
    else if (commitsLast30Days > 50) consistencyScore = 75;
    else if (commitsLast30Days > 20) consistencyScore = 60;
    else if (commitsLast30Days > 5) consistencyScore = 40;
    else if (commitsLast30Days > 0) consistencyScore = 25;
    else consistencyScore = 10;


      return {
      login: user.login,
      name: user.name,
      bio: user.bio,
      followers: user.followers,
      publicRepos: user.public_repos,
      createdAt: user.created_at,
      avatarUrl: user.avatar_url,
      stars,
      topLanguages,    
      mostStarredRepo,
      consistencyScore,  
    }

    
  }
