export class RingBuffer<T> {
  readonly #capacity: number;
  readonly #items: T[] = [];

  constructor(capacity: number) {
    this.#capacity = Math.max(1, capacity);
  }

  push(item: T): void {
    this.#items.push(item);
    if (this.#items.length > this.#capacity) {
      this.#items.shift();
    }
  }

  toArray(): T[] {
    return [...this.#items];
  }

  latest(limit = this.#capacity): T[] {
    return this.#items.slice(-limit);
  }
}
