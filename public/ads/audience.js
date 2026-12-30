// What the ad shop says about the players, and what other people say about the game. Edit this file by hand: the numbers come from PostHog, see "Advertising" in the README for the query.
/** `visitors` and `players` count a person once a day, because the game does not follow anybody from one day to the next. `players` started at least one game. `top` are visitors by country. */
export const AUDIENCE = {
  from: '2026-12-28', to: '2026-12-30', visitors: 1373, players: 875, games: 1369, countries: 63, phones: 1138,
  top: [['Lebanon', 781], ['United States', 129], ['France', 89], ['Canada', 59], ['United Arab Emirates', 42], ['United Kingdom', 33]],
};
/** Comments worth showing, word for word: { text, by: 'u/name', link: 'https://www.reddit.com/…' }. The section stays hidden while this is empty. */
export const COMMENTS = [];
/** Where the game is talked about: [what the link says, address]. Hidden while empty. */
export const LINKS = [];
