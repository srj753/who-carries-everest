// Photo slots. A slot without src shows a neutral placeholder that says what belongs there.
// To swap a photo: put the file in src/doc/img/, import it here, set src, alt, credit and license.
// Never use generated "documentary" images here.
import everestSunset from "./img/everest-sunset.jpg";
import baseCamp from "./img/base-camp.jpg";
import porter from "./img/porter.jpg";
import icefallQueue from "./img/icefall-queue.jpg";
import ladder from "./img/ladder.jpg";

export interface Photo {
  id: string;
  want: string;       // what the photo should show, used in the placeholder
  alt: string;        // alt text
  src?: string;
  pos?: string;       // CSS object-position for cropping
  credit?: string;    // photographer, source, date if known
  license?: string;
}

// Photos supplied by the group (Nov 2026). Sources and licenses still to be confirmed.
export const PHOTOS: Record<string, Photo> = {
  hero: {
    id: "hero", src: everestSunset, pos: "50% 40%",
    want: "Wide landscape of the Everest massif",
    alt: "The summit pyramid of Mount Everest at sunset under an orange sky, with snow-covered ridges in front",
  },
  industry: {
    id: "industry", src: baseCamp, pos: "50% 60%",
    want: "Base Camp tents in the climbing season",
    alt: "Panorama of Everest Base Camp: hundreds of yellow, orange and blue expedition tents on the rocky glacier below the Khumbu Icefall",
  },
  workers: {
    id: "workers", src: porter, pos: "70% 40%",
    want: "A worker carrying a load in the Khumbu",
    alt: "A porter in the Khumbu carrying a large basket load on a head strap, with snow peaks behind him",
  },
  icefall: {
    id: "icefall", src: icefallQueue, pos: "62% 50%",
    want: "Tall view of the Khumbu Icefall",
    alt: "A long line of climbers queueing up ladders through a narrow gap in the Khumbu Icefall",
  },
  ladder: {
    id: "ladder", src: ladder, pos: "60% 50%",
    want: "A ladder crossing in the icefall",
    alt: "A climber crossing a crevasse on an aluminium ladder among ice towers in the Khumbu Icefall",
  },
  closing: {
    id: "closing", src: everestSunset, pos: "50% 30%",
    want: "Quiet landscape, the mountain at dusk",
    alt: "Mount Everest at sunset",
  },
};
