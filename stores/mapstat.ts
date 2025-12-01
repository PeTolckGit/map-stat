import { PoligonItem } from "~/assets/poligons";
export const useStore = defineStore('appStore', {
    state: () => ({
        plgn_meta: [],
        plgn_coordinates: []
    }),
    actions: {
        setPlgnData(data: { plgn_meta: [], plgn_coordinates: [] }){
            this.plgn_meta = data.plgn_meta.map(p => Object.assign(p, { reg_exp: eval(p.reg_exp), parentId: p.parentId * 1, id: p.id * 1, center: eval(p.center) }));
            this.plgn_coordinates = data.plgn_coordinates.map(p => Object.assign(p, { coordinates: eval(p.coordinates), parentId: p.parentId * 1, id: p.id * 1 }));
        },
        addPoligon(poligon: PoligonItem){

        }
    }
})