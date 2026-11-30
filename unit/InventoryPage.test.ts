import { describe, it, expect, vi } from 'vitest';
import type { Page } from '@playwright/test';
import { InventoryPage } from '../pages/InventoryPage';

/**
 * A pretend Page whose locators return the given texts, so InventoryPage's
 * parsing can be tested without opening a browser.
 */
const fakePage = (texts: Record<string, string[]>) => {
  const locatorFor = (testId: string) => ({
    allInnerTexts: vi.fn().mockResolvedValue(texts[testId] ?? []),
    click: vi.fn(),
  });
  const page = {
    getByTestId: vi.fn(locatorFor),
    locator: vi.fn(() => locatorFor('')),
  };
  return page as unknown as Page & typeof page;
};

describe('InventoryPage', () => {
  describe('getPrices', () => {
    it('turns "$29.99" style text into numbers', async () => {
      const page = fakePage({ 'inventory-item-price': ['$29.99', '$7.99', '$15.99'] });
      expect(await new InventoryPage(page).getPrices()).toEqual([29.99, 7.99, 15.99]);
    });

    it('returns an empty list when there are no products', async () => {
      const page = fakePage({});
      expect(await new InventoryPage(page).getPrices()).toEqual([]);
    });
  });

  describe('getNames', () => {
    it('returns the product names as shown', async () => {
      const page = fakePage({ 'inventory-item-name': ['Sauce Labs Backpack', 'Sauce Labs Onesie'] });
      expect(await new InventoryPage(page).getNames()).toEqual(['Sauce Labs Backpack', 'Sauce Labs Onesie']);
    });
  });

  describe('cart buttons', () => {
    it('addToCart clicks the add-to-cart button for that product', async () => {
      const page = fakePage({});
      await new InventoryPage(page).addToCart('Test.allTheThings() T-Shirt (Red)');
      expect(page.getByTestId).toHaveBeenCalledWith('add-to-cart-test.allthethings()-t-shirt-(red)');
    });

    it('removeFromCart clicks the remove button for that product', async () => {
      const page = fakePage({});
      await new InventoryPage(page).removeFromCart('Sauce Labs Backpack');
      expect(page.getByTestId).toHaveBeenCalledWith('remove-sauce-labs-backpack');
    });
  });
});
