export const users = new Map(); // key: email -> user
let counter = 1;
export function nextId() { return String(counter++); }
