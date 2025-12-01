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
import { useWindowSize } from '@vueuse/core';
import { poligonTypes } from '~/assets/settings';
import { PoligonItem, getBooleanPointInPolygon } from '~/assets/poligons';
import { postData } from '~/assets/apiPost';
import * as turf from '@turf/turf';
import { apiHost } from '~/assets/settings';
const store             = useStore();
const plgnData          = ref([]);
const plgnCoordList     = ref([]);
const { width, height } = useWindowSize();
const mapCenter         = ref(defaultMapCenter);
const mapSize           = ref(11.99);
const mapPoligon        = ref([]);
const heightCorrect     = -100;
const map               = shallowRef<YMap | null>(null);
const dialogAdd         = ref(false);
const dialogDelete      = ref(false);
const editablePoligon   = ref(new PoligonItem());
const parentStack       = ref([]);
const headers = [
    { title: '#', align: 'end', key: 'id' },
    { title: 'Название', align: 'end', key: 'name' },
    { title: '', align: 'end', key: 'actions' }
];
let deletedPoligon      = {};

const { data, error } = useAsyncData('postAsyncData', async () => await $fetch(apiHost, {
    method: 'POST',
    body: [{ mode: "get", action: 'plgn_meta' }, { mode: "get", action: 'plgn_coordinates' }]
})
);

watch(data, (val) => {
    store.setPlgnData(val);
    const { plgn_meta, plgn_coordinates } = val;
    plgnData.value = plgn_meta;
    plgnCoordList.value = plgn_coordinates;
    plgnCoordList.value.forEach(p => {
        console.log('checkPoligon for ',p.id,';');
        turf.polygon(p.coordinates);
    })
    
});

editablePoligon.value.type = poligonTypes[1].type;

const parentCrumbs = computed(() => {
    return parentStack.value.map((it: PoligonItem) => (it.name));
});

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
    //refreshParentList();
    //console.log('Poligons onMounted editablePoligon.value: ',editablePoligon.value);
    // console.log('Poligons onMounted plgnData.value: ', plgnData);
    // console.log('Poligons onMounted plgnCoordList.value: ', plgnCoordList);
});

const editItem = (item) => {
    if(!!item && !!item.id){
        editablePoligon.value = item;        
        const _coordinates = plgnCoordList.value.find(c => c.id === item.id).coordinates;
        //console.log('editItem _coordinates: ',_coordinates);
        editablePoligon.value.coordinates = JSON.stringify(_coordinates);
        editablePoligon.value.lon = item.center[0];
        editablePoligon.value.lat = item.center[1];
        oneDetectPoint(item);
        dialogAdd.value = true;
        //console.log('editItem item: ',item);
    }
};

const savePoligon = () => {
    //console.log([Object.assign({ mode: "set", action: 'poligon' }, editablePoligon.value)]);
    postData([{ mode: "set", action: 'poligon', data: editablePoligon.value }]).then((data) => {
        console.log(data); // JSON data parsed by `response.json()` call
    });

};

const closeDelete = () => { 
    dialogDelete.value = false;
    deletedPoligon = {};
};

const deleteConfirm = (item: PoligonItem) => {
    deletedPoligon = item;
    dialogDelete.value = true;
};

const deletePoligon = () => {
    postData([{ mode: "set", action: 'poligon', del: deletedPoligon.id }]).then(({poligon}) => {
        if (!!poligon.result && poligon.result === 'success'){ 
            const idxd = plgnData.value.findIndex(item => item.id === deletedPoligon.id);
            if (idxd > -1) {
                plgnData.value.splice(idxd, 1);
            }
            const idxc = plgnCoordList.value.findIndex(item => item.id === deletedPoligon.id);
            if (idxc > -1) {
                plgnCoordList.value.splice(idxc, 1);
            }
            closeDelete();
        }
        console.log(data); // JSON data parsed by `response.json()` call
    });
}

const shopPoligonOnMap = (item: PoligonItem):void => {
    console.log('shopPoligonOnMap: ',item);
    mapPoligon.value = item.coordinates;
    mapSize.value = item.size;
    mapCenter.value = item.center;
}

const oneDetectPoint = (item: PoligonItem) => {
    console.log('oneDetectPoint item: ',item);
    if (!!item.id && plgnCoordList.value.length > 0){        
        const _coordinates = plgnCoordList.value.find(c => c.id === item.id).coordinates;
        //console.log('oneDetectPoint coordinates: ', _coordinates);
        mapPoligon.value = _coordinates;
        mapSize.value = item.size;
        mapCenter.value = item.center;
    }
}
</script>

<template>
    <v-toolbar>
        <v-toolbar-title>
            Управление полигонами
        </v-toolbar-title>
        <v-btn v-if="store.plgn_meta.length > 0" prepend-icon="mdi-map-plus" variant="text" size="small" @click="dialogAdd = true">
            новый полигон
        </v-btn>
    </v-toolbar>
    <v-card>
        <v-layout>
            <v-row>
                <v-col cols="12" md="3">
                    <v-data-table-virtual :headers="headers" :items="plgnData" :height="height - 75" fixed-header
                        density="compact" hover item-selectable>
                        <template v-slot:item.address="{ item }">
                            {{ item.address }} ({{ item.status }})
                        </template>
                        <template v-slot:item.actions="{ item }">
                            <div class="d-flex">
                                <v-icon class="me-2" @click="editItem(item)">
                                    mdi-pencil
                                </v-icon>
                                <v-icon class="me-2" @click="deleteConfirm(item)">
                                    mdi-delete
                                </v-icon>
                                <v-icon @click="oneDetectPoint(item)">
                                    mdi-map-search
                                </v-icon>
                            </div>
                        </template>
                    </v-data-table-virtual>
                </v-col>
                <v-col cols="12" md="9">
                    <v-main :height="height + heightCorrect">
                        <yandex-map v-model="map" :settings="{
                            location: {
                                center: mapCenter,
                                zoom: mapSize,
                            },
                        }" width="100%">
                            <yandex-map-default-scheme-layer />
                            <yandex-map-default-features-layer />
                            <!-- <yandex-map-clusterer v-model="clusterer" zoom-on-cluster-click :grid-size="(6 * 1)"> -->
                            <!-- <yandex-map-marker v-for="point in markers"
                            :settings="{ coordinates: point.coordinates, onClick: handleClick }">
                            <div class="marker" v-text="point.summ.toLocaleString()" :title="point.contract"
                                @click="openPointDialog(point)" />
                        </yandex-map-marker> -->
                            <!-- </yandex-map-clusterer> -->
                            <yandex-map-feature v-for="(feature, index) in features" :key="index" :settings="feature" />
                        </yandex-map>
                    </v-main>
                </v-col>
            </v-row>
            <AddPoligon 
                v-if="plgnData.length > 0" 
                v-model="dialogAdd" 
                :poligon-item="editablePoligon" 
                :plgn-data="plgnData" 
                :plgn-coord-list="plgnCoordList"
                @show-poligon="shopPoligonOnMap"/>
        </v-layout>
        <v-dialog v-model="dialogDelete" max-width="300px">
            <v-card>
                <v-card-title class="text-h5">Удалить этот полигон?</v-card-title>
                <v-card-actions>
                    <v-spacer></v-spacer>
                    <v-btn color="blue-darken-1" variant="text" @click="closeDelete">Отмена</v-btn>
                    <v-btn color="blue-darken-1" variant="text" @click="deletePoligon">Удалить</v-btn>
                    <v-spacer></v-spacer>
                </v-card-actions>
            </v-card>
        </v-dialog>
    </v-card>
</template>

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