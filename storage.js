const DEFAULT_DELAY_MS = 50;

function delay(ms = DEFAULT_DELAY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const memory = new Map();

async function save(code, url) {
  await delay();
  memory.set(code, url);
}

async function get(code) {
  await delay();
  return memory.get(code);
}

module.exports = {
  save,
  get,
};



