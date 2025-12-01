<template>
    <div class="position-absolute ma-3 d-flex" style="z-index: 100;">
        <v-btn v-for="region in regions" size="small" class="mr-3" :text="region.name"
            @click="setRegion(region);"></v-btn>
        <v-btn v-show="regionTree.length > 0" @click="listAreaToggle = !listAreaToggle" size="small">список районов</v-btn>
    </div>
    <list-area v-show="listAreaToggle" :tree-data="regionTree"
        @show-area="showArea" :height="$props.height"/>
    <yandex-map v-model="map" :settings="{
        location: {
            center: mapCenter,
            zoom: mapSize,
        },
    }" width="100%">
        <yandex-map-default-scheme-layer />
        <yandex-map-default-features-layer />
        <!-- <yandex-map-clusterer v-model="clusterer" zoom-on-cluster-click :grid-size="(6 * 1)"> -->
            <yandex-map-marker v-for="point in markers"
                :settings="{ coordinates: point.coordinates, onClick: handleClick }">
                <div class="marker" v-text="point.summ.toLocaleString()" :title="point.contract"
                    @click="openPointDialog(point)" />
            </yandex-map-marker>
        <!-- </yandex-map-clusterer> -->
        <yandex-map-feature v-for="(feature, index) in features" :key="index" :settings="feature" />
    </yandex-map>
    <v-dialog v-model="pointDialog" width="300">
        <v-card>
            <v-card-text>
                <v-textarea 
                    v-model="pointDialogData.address" 
                    variant="outlined" size="small" label="Адрес" 
                    :append-inner-icon="!pointDialogCopied.address ? 'mdi-content-copy' : 'mdi-check'"
                    :color="pointDialogCopied.address ? 'green' : ''"
                    @click:append-inner="copyToClipboard(pointDialogData.address, 'address')">
                </v-textarea>
                <v-text-field 
                    v-model="pointDialogData.summ" 
                    variant="outlined" size="small" label="Сумма" 
                    :append-inner-icon="!pointDialogCopied.summ ? 'mdi-content-copy' : 'mdi-check'"
                    :color="pointDialogCopied.summ ? 'green' : ''"
                    @click:append-inner="copyToClipboard(pointDialogData.summ, 'summ')">
                </v-text-field>
                <v-text-field 
                    v-model="pointDialogData.contract" 
                    variant="outlined" size="small" label="Счёт" 
                    :append-inner-icon="!pointDialogCopied.contract ? 'mdi-content-copy' : 'mdi-check'"
                    :color="pointDialogCopied.contract ? 'green' : ''"
                    @click:append-inner="copyToClipboard(pointDialogData.contract, 'contract')">
                </v-text-field>
                <v-card-actions>
                    <v-spacer></v-spacer>
                    <v-btn variant="text" @click="pointDialog = false" size="small">закрыть</v-btn>
                </v-card-actions>
            </v-card-text>
        </v-card>
    </v-dialog>
</template>

<script setup lang="ts">
import type {
    LngLat, YMap, /*YMapFeatureDataSourceProps,*/ YMapFeatureProps
} from '@yandex/ymaps3-types';
import type { YMapClusterer } from '@yandex/ymaps3-types/packages/clusterer';
import {
    YandexMap,
    YandexMapClusterer,
    YandexMapDefaultSchemeLayer,
    YandexMapDefaultFeaturesLayer,
    //YandexMapDefaultMarker,
    YandexMapMarker,
    YandexMapFeature
} from 'vue-yandex-maps';
import { defaultMapCenter } from '~/assets/settings';

const defPointDialogCopied = {
    address: false,
    summ: false,
    contract: false
}

const props             = defineProps(['height', 'pointCollection']);
const selectedArea      = ref();
const selectedRegion    = ref();
const mapCenter         = ref(defaultMapCenter);
const mapSize           = ref(11.99);
const mapPoligon        = ref();
const clusterer         = shallowRef<YMapClusterer | null>(null);
const listAreaToggle    = ref(false);
const map               = shallowRef<YMap | null>(null);
const pointDialog       = ref(false);
const pointDialogData   = ref({});
const pointDialogCopied = ref(Object.assign({}, defPointDialogCopied));
const treeElement       = ref({});
const store             = useStore();
const plgnData          = store.plgn_meta || [];//usePoligons().value.map(i => Object.assign({}, i));
const plgnCoordList     = store.plgn_coordinates || []; //useCoordList().value.map(i => Object.assign({}, i));


type TreeElement = {
    id: number;
    branch: number;
    title: string;
    children: TreeElement[] | undefined;
    summ: number;
    _new: boolean;
}

const defaultSettings = {
    geometry: {
        type: 'Polygon',
    },
    style: {
        stroke: [{
            color: '#006efc',
            width: 4,
        }],
        fill: 'rgba(56, 56, 219, 0.5)',
    },
} satisfies Omit<YMapFeatureProps, 'geometry'> & { geometry: Partial<YMapFeatureProps['geometry']> };

const features = ref([
    {
        ...defaultSettings,
        geometry: {
            ...defaultSettings.geometry,
            coordinates: mapPoligon
        },
    }
]);

onMounted(() => {
    setRegion(regions.value[0]);
});

const openPointDialog = (point:object) => {
    pointDialogCopied.value = Object.assign({}, defPointDialogCopied);
    pointDialog.value = true;
    pointDialogData.value = point;
}

const copyToClipboard = (text:string, key: string) => {
    console.log('copyToClipboard: ', text);
    window.navigator.clipboard.writeText(text).then(
        () => {
            pointDialogCopied.value[key] = true;
            console.log('text copied!');
        },
        (e) => {
            console.error('no copied...',e)
        });
}

const setRegion = (region) => {
    selectedRegion.value = region;
    setArea(region.id);
}

const setArea = (areaId: number) => {     
    const poligElem = plgnCoordList.find(pcIt => pcIt.id === areaId);
    const poligItem = plgnData.find(pgIt => pgIt.id === areaId);
    selectedArea.value = poligElem;
    mapCenter.value = poligItem.center;
    mapSize.value = poligItem.size;
    mapPoligon.value = poligElem.coordinates;
}

const showArea = (_treeElement) => {
    console.log('showArea in MapBlock! ', _treeElement);
    treeElement.value = _treeElement;
    setArea(_treeElement.id);
}

const handleClick = (e) => { console.log('handleClick e: ',e)}

const regions = computed(() => plgnData.filter(p => p.parentId === 0));

const markers = computed(() => {
    // console.log('computed markers selectedRegion: ', selectedRegion.value, '; props.pointCollection: ', props.pointCollection);
    // console.log('computed markers selectedArea: ', selectedArea.value);

    if (!!props.pointCollection && props.pointCollection.length > 0){
        // const acc = findArrayForMarkers(treeElement.value);
        //console.log('markers acc: ',acc);
        const points = props.pointCollection.filter(p => p.parentColl.some(pc => pc.id === treeElement.value.id));
        //console.log('markers points: ',points);
        return points;
    }
    return [];
});

//watch(markers, (val) => { console.log('watch markers: ',val); });

type itemObject = { id: number, parentId: number } | undefined;

const regionTree = computed(() => {
    const tree: TreeElement[] = [];
    const ids: number[] = [];

    /**сначала ищем список точек, уже после создаём элемент.
     * т.е. надо пройтись по всей ветке точек. 
     * Возможно надо задействовать <parentColl>, что бы прогнозировать
     * дерево...
    */
   
    props.pointCollection.forEach(it => {
        //const _branch = branch.find(brIt => brIt.id === parentObj.id)
        let branch = tree;
        it.parentColl.forEach((pcIt, i) => {            
            const _branch = branch.find(b => pcIt.id === b.id);
            if(!!_branch && _branch.id){
                _branch.summ += it.summ;
                branch = _branch.children;
            }
            else{
                const __branch = {
                    id: pcIt.id,
                    branch: pcIt.id,
                    title: plgnData.find(pd => pd.id === pcIt.id).name,
                    children: [],
                    summ: it.summ,
                    _new: true
                }
                branch.push(__branch);
                branch = __branch.children;
            }
        });
    });
    return tree;
});

</script>

<style>
.v-list-item-title {
    font-size: 12px !important;
}
.marker {
    position: relative;
    width: auto;
    padding: 0 5px;
    height: 20px;
    background: #ff0000;
    border: 1px solid #fff;
    box-shadow: 0 0 5px rgba(0, 0, 0, 0.5);
    text-align: center;
    color: #fff;
    line-height: 20px;
    font-size: 12px;
    border-radius: 2px;
    cursor: pointer;
}
</style>