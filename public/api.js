import { readFile } from "node:fs/promises";

export async function getresturants() {
  const data = await readFile("../data/restaurants.json", "utf-8");
  return JSON.parse(data);
}

