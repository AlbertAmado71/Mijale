// State aerial photo sources whose published terms let anyone use them (tested in providers.test.ts; `npm test`).
// Before adding a state: read its terms, write down where the permission comes from, and test an address in it.
// Left out on purpose: Texas (6-inch photos are licensed) and Virginia (state law limits what measurements from
// its photos may be used for).

export interface Source {
  name: string;
  /** ArcGIS service. ImageServer uses /exportImage, MapServer uses /export. */
  url: string;
  /** Shown under the photo. */
  credit: string;
  /** Where the permission comes from. */
  terms: string;
}

export const SOURCES: Record<string, Source> = {
  CT: {
    name: 'Connecticut',
    url: 'https://cteco.uconn.edu/ctraster/rest/services/images/Ortho_2023_tiled/ImageServer',
    credit: 'CT ECO',
    terms: 'CC0, confirmed by the CT GIS Office (email of 2024-11-02, in osmlab/editor-layer-index)',
  },
  DC: {
    name: 'Washington, DC',
    url: 'https://imagery.dcgis.dc.gov/dcgis/rest/services/Ortho/Ortho_2025/ImageServer',
    credit: 'DC GIS (CC BY 4.0)',
    terms: 'CC BY 4.0 (service licenseInfo): the credit is required',
  },
  DE: {
    name: 'Delaware',
    url: 'https://imagery.firstmap.delaware.gov/imagery/rest/services/DE_Imagery/DE_Imagery_2024/ImageServer',
    credit: 'Delaware FirstMap',
    terms: 'Use constraints: none (service licenseInfo)',
  },
  IN: {
    name: 'Indiana',
    url: 'https://di-ingov.img.arcgis.com/arcgis/rest/services/DynamicWebMercator/Indiana_Current_Imagery/ImageServer',
    credit: 'Indiana Geographic Information Office',
    terms: 'CC0 (registry.opendata.aws/in-imagery)',
  },
  KY: {
    name: 'Kentucky',
    url: 'https://kygisserver.ky.gov/arcgis/rest/services/WGS84WM_Services/Ky_Imagery_Phase3_3IN_WGS84WM/MapServer',
    credit: 'KyFromAbove',
    terms: 'Public domain (KyFromAbove distribution policy)',
  },
  MD: {
    name: 'Maryland',
    url: 'https://mdgeodata.md.gov/imagery/rest/services/SixInch/SixInchImagery/ImageServer',
    credit: 'State of Maryland, MD iMAP',
    terms: 'May be freely distributed, crediting the State of Maryland (geodata.md.gov MD_SixInchImagery item info)',
  },
  NC: {
    name: 'North Carolina',
    url: 'https://services.nconemap.gov/secure/rest/services/Imagery/Orthoimagery_Latest/ImageServer',
    credit: 'NC OneMap, NC Center for Geographic Information and Analysis',
    terms: 'Free and unrestricted use (nconemap.gov/pages/terms)',
  },
  NH: {
    name: 'New Hampshire',
    url: 'https://nhgeodata.unh.edu/image/rest/services/ImageServices/NH_2021_2022_6in_RGB/ImageServer',
    credit: 'NH GRANIT',
    terms: 'Use constraints: none (metadata, confirmed by NH GRANIT)',
  },
  OH: {
    name: 'Ohio',
    url: 'https://maps.ohio.gov/image/rest/services/osip_most_current/ImageServer',
    credit: 'Ohio Statewide Imagery Program',
    terms: 'Available for public use, as is (service licenseInfo)',
  },
  TN: {
    name: 'Tennessee',
    url: 'https://tnmap.tn.gov/arcgis/rest/services/BASEMAPS/IMAGERY_WEB_MERCATOR/MapServer',
    credit: 'TDOT Aerial Surveys',
    terms: 'Public domain, confirmed by TNMap (email of 2024-03-05, in osmlab/editor-layer-index)',
  },
  VT: {
    name: 'Vermont',
    url: 'https://maps.vcgi.vermont.gov/arcgis/rest/services/EGC_services/IMG_VCGI_CLR_WM_CACHE/ImageServer',
    credit: 'VCGI',
    terms: 'Use constraints: none (service licenseInfo)',
  },
};

/** Size of the square photo in pixels, and how much ground it shows. */
export const IMAGE_PX = 1280;
export const SPANS_M = { far: 90, near: 45 } as const;
export type Zoom = keyof typeof SPANS_M;

const R = 6378137; // Web Mercator sphere
const rad = Math.PI / 180;

/** Export URL for a square photo centered on a point. Web Mercator stretches distances by 1/cos(latitude). */
export function photoUrl(source: Source, at: { lat: number; lng: number }, zoom: Zoom) {
  const x = at.lng * rad * R;
  const y = Math.log(Math.tan(Math.PI / 4 + (at.lat * rad) / 2)) * R;
  const half = SPANS_M[zoom] / 2 / Math.cos(at.lat * rad);
  const op = source.url.endsWith('/ImageServer') ? 'exportImage' : 'export';
  const q = new URLSearchParams({
    bbox: [x - half, y - half, x + half, y + half].map((n) => n.toFixed(3)).join(','),
    bboxSR: '3857', imageSR: '3857', size: `${IMAGE_PX},${IMAGE_PX}`, format: 'jpg', f: 'image',
  });
  return `${source.url}/${op}?${q}`;
}

/** Ground meters per photo pixel. */
export const metersPerPixel = (zoom: Zoom) => SPANS_M[zoom] / IMAGE_PX;
