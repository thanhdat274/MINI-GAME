export const isPage = path => /^\/(?!api(?:\/|$)|assets(?:\/|$))[a-z0-9_-]+(?:\/[a-z0-9_-]+)?\/?$/i.test(path)
