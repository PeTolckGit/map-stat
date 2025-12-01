import * as turf from '@turf/turf';
import type { LngLat } from '@yandex/ymaps3-types';

export class PoligonItem {
    id?: number;
    type: string = 'settlement';
    coordinates: Array<any> = [[]];
    name: string = '';
    center: Array<any> = [0, 0];
    size: number = 11;
    parentId: number = 0;
    parentType: string = '';
    reg_exp: Array<RegExp> = [];
    public get length() { return this.coordinates[0].length };
    public set lon(val) { this.center[0] = val };
    public get lon() { return this.center[0] };
    public set lat(val) { this.center[1] = val };
    public get lat() { return this.center[1] };
    public set osm(val:string) {
        try {
            const _osmOb = JSON.parse(val);
            const osmOb = _osmOb[0];
            console.log('osmOb: ',osmOb);
            if (!!osmOb.name) {
                this.name = osmOb.name;
            }
            if (!!osmOb.lon) {
                this.lon = osmOb.lon;
            }
            if (!!osmOb.lat) {
                this.lat = osmOb.lat;
            }
            if (!!osmOb.geojson && !!osmOb.geojson.coordinates) {
                this.coordinates = osmOb.geojson.coordinates;
                const features = turf.points(this.coordinates[0]);
                const center = turf.center(features);
                if (!!center.geometry && !!center.geometry.coordinates) {
                    this.lon = center.geometry.coordinates[0];
                    this.lat = center.geometry.coordinates[1];
                }
            }
            if(!!this.osmAddHook && typeof this.osmAddHook === 'function'){
                this.osmAddHook(this);
            }
        }
        catch (e) {
            alert('OSM Объект имеет не верный формат');
        }
    };
    public set ya(val:string){
        try {
            const _yaOb = JSON.parse(val);
            const yaOb = _yaOb.data.items[0];
            console.log('yaOb: ', yaOb);
            if(!!yaOb.title){
                this.name = yaOb.title;                
            }
            if (!!yaOb.coordinates && yaOb.coordinates.length === 2){
                this.lon = yaOb.coordinates[0];
                this.lat = yaOb.coordinates[1];
                this.center = yaOb.coordinates;
            }
            if (!!yaOb.displayGeometry && !!yaOb.displayGeometry.geometries && !!yaOb.displayGeometry.geometries[0] && !!yaOb.displayGeometry.geometries[0].coordinates){
                console.log('yaOb.displayGeometry.geometries[0].coordinates: ', yaOb.displayGeometry.geometries[0].coordinates[0][0]);
                this.coordinates = yaOb.displayGeometry.geometries[0].coordinates;
                this.coordinates[0].push(yaOb.displayGeometry.geometries[0].coordinates[0][0]);
            }
            if (!!this.osmAddHook && typeof this.osmAddHook === 'function') {
                this.osmAddHook(this);
            }
        }
        catch (e){
            alert('Ya Объект имеет не верный формат');
        }
    }
    public osmAddHook?:Function;
}

export const getBooleanPointInPolygon = (polygon: LngLat[][], point: LngLat): boolean => {
    const pt = turf.point(point);
    const poly = turf.polygon(polygon);
    return turf.booleanPointInPolygon(pt, poly);
};

export class PointItem {
    id?: number;
    name?: string;
    coordinates?: object;
    properties?: object;
    region?: number;
    city?: number;
    district?: number;
    microDistrict?: number;
    districtName?: string;
    regionName?: string;
    cityName?: string;
    summ?: number;
    address?: string;
    contract?: number;
}

export class RawPointItem {
    id: number = 0;
    coordinates: object  = [];
    properties: object = {};
    parentId: number = 0;
    parentColl: object = [];
    summ: number = 0;
    address: string = '';
    contract: number = 0;
}

export class CoordItem {
    id: number = 1;
    coordinates: [][] = [[]];
    parentId: number = 0;
}