// Set by src/proxy.ts on every page request: the path and query the admin asked for. When a page
// finds no session it sends them to /login?next=<that path>, and the login brings them back.
export const PATH_HEADER = 'x-sjoy-path';
