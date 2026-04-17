export default class RequestQueue {
  constructor(concurrency, delayMs = 0) {
    this.concurrency = concurrency;
    this.delayMs = delayMs;
    this.running = 0;
    this.queue = [];
  }
  async add(task) {
    return new Promise((resolve, reject) => {
      this.queue.push({ task, resolve, reject });
      this.processNext();
    });
  }
  async processNext() {
    if (this.running >= this.concurrency || this.queue.length === 0) return;
    this.running++;
    const { task, resolve, reject } = this.queue.shift();
    try { resolve(await task()); } catch (error) { reject(error); }
    finally {
      if (this.delayMs > 0) await new Promise(r => setTimeout(r, this.delayMs));
      this.running--;
      this.processNext();
    }
  }
}

export const httpLimiter = new RequestQueue(1, 500);
export const taskLimiter = new RequestQueue(3, 0);
