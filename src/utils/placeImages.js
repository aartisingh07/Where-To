/**
 * Local category image system for place cards and "Tonight's Idea".
 * Geoapify does not reliably provide place photos, so we resolve every place
 * to a curated local asset (once added) or a warm tinted SVG placeholder.
 *
 * TODO: Add your own local photos under `src/assets/places/` and import them
 * below (e.g. `import cafeImg from '../assets/places/cafe.jpg';`) to replace
 * the SVG placeholders automatically. Recommended free sources: Unsplash / Pexels.
 *
 * Suggested images to add (landscape 16:10 or 4:3, ~1000px wide):
 *   1. src/assets/places/cafe.jpg       — Search: "warm cozy coffee shop table sunlight"
 *   2. src/assets/places/restaurant.jpg — Search: "intimate bistro dinner table warm light"
 *   3. src/assets/places/park.jpg       — Search: "sunny city park walking path trees"
 *   4. src/assets/places/bar.jpg        — Search: "cozy evening lounge bar warm ambient"
 *   5. src/assets/places/museum.jpg     — Search: "minimalist art gallery interior daylight"
 *   6. src/assets/places/shopping.jpg   — Search: "boutique market street storefronts"
 *   7. src/assets/places/viewpoint.jpg  — Search: "golden hour city skyline viewpoint"
 *   8. src/assets/places/default.jpg    — Search: "warm neighborhood street cafe afternoon"
 */

export const placeImages = {
  cafe: {
    key: 'cafe',
    label: 'Cafe',
    src: null, // TODO: replace with imported cafe.jpg
    alt: 'Warm coffee shop table in soft afternoon light',
    bgVar: 'var(--accent-terracotta-soft)',
    accentVar: 'var(--accent-terracotta)',
  },
  restaurant: {
    key: 'restaurant',
    label: 'Food & Dining',
    src: null, // TODO: replace with imported restaurant.jpg
    alt: 'Inviting dining table ready for friends',
    bgVar: 'var(--accent-terracotta-soft)',
    accentVar: 'var(--accent-terracotta)',
  },
  park: {
    key: 'park',
    label: 'Park & Walk',
    src: null, // TODO: replace with imported park.jpg
    alt: 'Leafy park pathway in gentle daylight',
    bgVar: 'var(--accent-olive-soft)',
    accentVar: 'var(--accent-olive)',
  },
  bar: {
    key: 'bar',
    label: 'Nightlife',
    src: null, // TODO: replace with imported bar.jpg
    alt: 'Evening hangout lounge with warm lighting',
    bgVar: 'var(--bg-surface-alt)',
    accentVar: 'var(--accent-terracotta)',
  },
  museum: {
    key: 'museum',
    label: 'Museum & Culture',
    src: null, // TODO: replace with imported museum.jpg
    alt: 'Quiet gallery interior with natural light',
    bgVar: 'var(--bg-surface-alt)',
    accentVar: 'var(--accent-olive)',
  },
  shopping: {
    key: 'shopping',
    label: 'Markets & Shops',
    src: null, // TODO: replace with imported shopping.jpg
    alt: 'Local market lane and indie storefronts',
    bgVar: 'var(--accent-olive-soft)',
    accentVar: 'var(--accent-olive)',
  },
  viewpoint: {
    key: 'viewpoint',
    label: 'Viewpoint',
    src: null, // TODO: replace with imported viewpoint.jpg
    alt: 'Scenic overlook at golden hour',
    bgVar: 'var(--accent-terracotta-soft)',
    accentVar: 'var(--accent-terracotta)',
  },
  default: {
    key: 'default',
    label: 'Neighborhood Spot',
    src: null, // TODO: replace with imported default.jpg
    alt: 'Neighborhood hangout spot in warm daylight',
    bgVar: 'var(--bg-surface-alt)',
    accentVar: 'var(--accent-terracotta)',
  },
};

export const getPlaceImageEntry = (category = '') => {
  const c = String(category).toLowerCase();
  if (c.includes('cafe') || c.includes('coffee') || c.includes('bakery') || c.includes('tea')) {
    return placeImages.cafe;
  }
  if (
    c.includes('restaurant') ||
    c.includes('food') ||
    c.includes('dining') ||
    c.includes('brunch') ||
    c.includes('bistro')
  ) {
    return placeImages.restaurant;
  }
  if (
    c.includes('park') ||
    c.includes('garden') ||
    c.includes('trail') ||
    c.includes('forest') ||
    c.includes('lake') ||
    c.includes('beach')
  ) {
    return placeImages.park;
  }
  if (c.includes('bar') || c.includes('pub') || c.includes('club') || c.includes('concert') || c.includes('lounge')) {
    return placeImages.bar;
  }
  if (c.includes('museum') || c.includes('gallery') || c.includes('library') || c.includes('monument') || c.includes('study')) {
    return placeImages.museum;
  }
  if (c.includes('shop') || c.includes('mall') || c.includes('market') || c.includes('arcade') || c.includes('book')) {
    return placeImages.shopping;
  }
  if (c.includes('view') || c.includes('sunset') || c.includes('peak') || c.includes('attraction') || c.includes('fort')) {
    return placeImages.viewpoint;
  }
  return placeImages.default;
};
