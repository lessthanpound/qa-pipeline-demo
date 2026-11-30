import { describe, it, expect } from 'vitest';
import { slug } from '../pages/InventoryPage';

// Expected values are the real data-test ids on saucedemo, minus the "add-to-cart-" prefix.
describe('slug', () => {
  it('lowercases and replaces spaces with dashes', () => {
    expect(slug('Sauce Labs Backpack')).toBe('sauce-labs-backpack');
  });

  it('leaves existing dashes alone', () => {
    expect(slug('Sauce Labs Bolt T-Shirt')).toBe('sauce-labs-bolt-t-shirt');
  });

  it('keeps punctuation the way saucedemo does', () => {
    expect(slug('Test.allTheThings() T-Shirt (Red)')).toBe('test.allthethings()-t-shirt-(red)');
  });
});
