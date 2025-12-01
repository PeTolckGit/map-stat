// import type { LngLat, PolygonGeometry } from '@yandex/ymaps3-types';

declare global {
    const turf: typeof import('@turf/turf');
}

// ymaps3.ready.then(() => {
//     ymaps3.import.registerCdn('https://cdn.jsdelivr.net/npm/{package}', '@yandex/ymaps3-default-ui-theme@0.0');
// });

// export const CIRCLE_RADIUS = 3;
// export const CHANGE_SIZE_CIRCLE_RADIUS_COEFFICIENT = 1.2;
// export const DRAGGABLE_CIRCLE_RADIUS_COEFFICIENT = 0.8;

// export const getCircleGeoJSON = (center: LngLat, radiusKilometers: number): PolygonGeometry => {
//     const { geometry } = turf.circle(center, radiusKilometers, { units: 'kilometers' });
//     return geometry as PolygonGeometry;
// };

// export const getDistanceBetweenPoints = (circleCenter: LngLat, currentMouseCoordinates: LngLat): number => {
//     if (!currentMouseCoordinates || !circleCenter) return CIRCLE_RADIUS;
//     const from = turf.point(circleCenter);
//     const to = turf.point(currentMouseCoordinates);
//     return turf.distance(from, to, { units: 'kilometers' });
// };

// export const getCenterOfCircle = (coordinates: LngLat[][]): LngLat => {
//     const polygon = turf.polygon(coordinates);
//     const center = turf.center(polygon);
//     return center.geometry.coordinates as LngLat;
// };

export const getBooleanPointInPolygon = (polygon: LngLat[][], point: LngLat): boolean => {
    const pt = turf.point(point);
    const poly = turf.polygon(polygon);
    return turf.booleanPointInPolygon(pt, poly);
};

// export const getSliderPercent = (currentValue: number, max: number, min: number) => {
//     const percent = ((currentValue - min) / (max - min)) * 100;
//     return percent;
// };

// export const getSliderValueHeight = (sliderHeight: number, thumbHeight: number, percent: number) => {
//     const offset =
//         sliderHeight - ((percent / 100) * (sliderHeight - thumbHeight) + thumbHeight / 2) - sliderHeight - 58;
//     return offset;
// };
