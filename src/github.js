/** Read a public contribution calendar from the GitHub GraphQL API. */

const LOGIN = /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i;
const QUERY = `query($login: String!) {
  user(login: $login) {
    contributionsCollection {
      contributionCalendar { weeks { contributionDays { date contributionCount } } }
    }
  }
}`;

/**
 * @param {string} login @param {string} token
 * @param {{ fetch?: typeof fetch, endpoint?: string, timeout?: number }} [options]
 * @returns {Promise<{ days: import('./calendar.js').Day[], to: string }>}
 */
export async function fetchContributions(login, token, options = {}) {
  const { fetch: request = fetch, endpoint = 'https://api.github.com/graphql', timeout = 20_000 } = options;
  if (!LOGIN.test(login)) throw new TypeError(`"${login}" is not a GitHub username`);
  if (!token) throw new Error('a GitHub token is needed to read contributions: set GITHUB_TOKEN');

  const response = await request(endpoint, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'gitkolam' },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
    redirect: 'error', // never carry the token to another host
    signal: AbortSignal.timeout(timeout),
  });
  if (response.status === 401) throw new Error('GitHub rejected the token (401)');
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const body = await response.json();
  const weeks = body?.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!Array.isArray(weeks)) {
    const reason = body?.errors?.[0]?.message;
    throw new Error(reason ? `GitHub said: ${String(reason).slice(0, 200)}` : `no contributions found for "${login}"`);
  }
  const days = weeks.flatMap((week) => week.contributionDays)
    .map((day) => ({ date: day.date, count: day.contributionCount }));
  const last = days.at(-1);
  if (!last) throw new Error(`no contributions found for "${login}"`);
  return { days, to: last.date }; // GitHub's own "today", so time zones cannot shift the grid
}
