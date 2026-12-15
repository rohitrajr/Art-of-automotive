/**
 * Centralized image configuration for THE ART OF AUTOMOTIVE (AOA).
 * Swap any URL below to update photography site-wide.
 */

export interface ImageAsset {
  src: string;
  alt: string;
  caption?: string;
}

export const AOA_IMAGES = {
  heroCar: {
    src: '/src/assets/images/hero_hypercar_studio_1797330727774.jpg',
    alt: 'AOA flagship luxury hypercar in side profile inside a bright monochrome studio',
    caption: 'AOA-01 Prototype Studio Profile',
  },
  aboutGallery: [
    {
      src: '/src/assets/images/about_silhouette_sun_1797330728071.jpg',
      alt: 'Luxury coupe silhouette framed against a glowing burnt-orange circular sun in a concrete gallery',
      caption: 'Horizon Silhouette',
    },
    {
      src: '/src/assets/images/collection_supercar_1797330727183.jpg',
      alt: 'Mid-engine carbon supercar highlighted with racing-orange contour reflections',
      caption: 'Carbon Sculpture',
    },
    {
      src: '/src/assets/images/collection_grand_tourer_1797330727845.jpg',
      alt: 'Luxury grand tourer coupe navigating a misty alpine pass at twilight',
      caption: 'Alpine Heritage',
    },
  ] as ImageAsset[],
  collection: {
    supercar: {
      src: '/src/assets/images/collection_supercar_1797330727183.jpg',
      alt: 'AOA Apex V12 Supercar in matte carbon fiber with racing-orange rim reflections',
      caption: 'The Supercar',
    },
    grandTourer: {
      src: '/src/assets/images/collection_grand_tourer_1797330727845.jpg',
      alt: 'AOA Solstice GT Grand Tourer coupe poised on a wet mountain pass',
      caption: 'The Grand Tourer',
    },
    electricIcon: {
      src: '/src/assets/images/collection_electric_icon_1797330727308.jpg',
      alt: 'AOA Volt-X Electric Hyper-GT with full-width glowing orange horizon tail bar',
      caption: 'The Electric Icon',
    },
  },
  cinematic: {
    src: '/src/assets/images/cinematic_cockpit_motion_1797330727773.jpg',
    alt: 'High-speed night track view of a luxury sports car trailing vivid orange taillight streaks',
    caption: 'Nocturnal Velocity',
  },
} as const;
