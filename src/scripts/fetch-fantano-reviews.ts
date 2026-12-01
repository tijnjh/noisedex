import * as cheerio from "cheerio";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cwd } from "node:process";

interface Post {
  id: string;
}

const reviewsFile = path.join(cwd(), "src", "data", "fantano-reviews.json");

async function swipeKey() {
  const html = await fetch("https://theneedledrop.com/").then((r) => r.text());
  const key = cheerio.load(html)("[data-key]").attr("data-key");
  if (!key) throw new Error("couldn't find key");
  return key;
}

async function fetchReviews() {
  const key = await swipeKey();

  const url = `https://theneedledrop.com/ghost/api/content/search-index/posts/?key=${key}`;
  const res: { posts: Post[] } = await fetch(url).then((r) => r.json());

  // the index only has the newest 10,000 posts, so keep the older ones from the last run
  const known: Post[] = JSON.parse(await readFile(reviewsFile, "utf8"));
  const fresh = new Set(res.posts.map((post) => post.id));
  const posts = [...res.posts, ...known.filter((post) => !fresh.has(post.id))];

  await writeFile(reviewsFile, `${JSON.stringify(posts, null, 2)}\n`);
}

void fetchReviews();
