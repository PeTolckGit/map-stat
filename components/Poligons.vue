<template>
    <v-navigation-drawer v-model="model" width="500" :location="$vuetify.display.mobile ? 'bottom' : 'right'" temporary>
        <v-card>
            <v-card-text>
                <v-data-table-virtual :headers="headers" :items="plgnData" :height="height - 50" fixed-header
                    density="compact">
                    <template v-slot:top>
                        <v-toolbar flat>
                            <v-toolbar-title>

                            </v-toolbar-title>
                            <v-btn prepend-icon="mdi-map-plus" variant="text" size="small" @click="dialogAdd = true">
                                новый полигон
                            </v-btn>
                        </v-toolbar>
                    </template>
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
            </v-card-text>
            <template v-slot:title>
                <div class="d-flex justify-space-between">
                    Управление полигонами
                    <v-spacer></v-spacer>
                    <v-btn icon="mdi-close" variant="text" @click="model = false" size="small"></v-btn>
                </div>
            </template>
        </v-card>
        <v-dialog v-model="dialogAdd" min-width="400" max-width="800">
            <v-card title="Добавить полигон">
                <template v-slot:text>
                    <v-form>
                        <v-row>
                            <v-col class="d-flex">
                                <v-breadcrumbs :items="parentCrumbs"></v-breadcrumbs>
                                <v-btn v-if="parentStack.length > 0" icon="mdi-arrow-left-circle-outline" variant="text"
                                    density="compact" class="mt-4" @click="delParent">
                                </v-btn>
                                <div>
                                    <v-select v-show="stacParentAdd && parentsList.length > 0"
                                        v-model="editabelPoligon.parentId" :items="parentsList" item-title="name"
                                        item-value="id" density="compact" variant="outlined" label="Относится к"
                                        :append-icon="parentCrumbs.length < 2 ? 'mdi-plus' : null"
                                        @click:append="addParent" hide-details>
                                    </v-select>
                                </div>
                            </v-col>
                        </v-row>
                        <v-row>
                            <v-col>
                                <v-textarea v-model="editabelPoligon.osm" label="OSM" density="compact"
                                    variant="outlined"></v-textarea>
                            </v-col>
                        </v-row>
                        <v-row>
                            <v-col>
                                <v-text-field v-model="editabelPoligon.name" label="название" density="compact"
                                    variant="outlined">
                                </v-text-field>
                            </v-col>
                        </v-row>
                        <v-row>
                            <v-col>
                                <v-text-field v-model="editabelPoligon.lon" label="центр долгота" density="compact"
                                    variant="outlined"></v-text-field>
                            </v-col>
                            <v-col>
                                <v-text-field v-model="editabelPoligon.lat" label="центр широта" density="compact"
                                    variant="outlined"></v-text-field>
                            </v-col>
                        </v-row>
                        <v-row>
                            <v-col>
                                <v-textarea v-model="editabelPoligon.coordinates" label="координаты" density="compact"
                                    variant="outlined"></v-textarea>
                            </v-col>
                        </v-row>
                    </v-form>
                </template>
                <template v-slot:actions>
                    <v-spacer></v-spacer>
                    <v-btn @click="closeEditDialog">отмена</v-btn>
                    <v-btn @click="savePoligon">сохранить</v-btn>
                </template>
            </v-card>
        </v-dialog>
        <v-dialog v-model="dialogDelete" max-width="300px">
            <v-card>
                <v-card-title class="text-h5">Удалить этот адрес?</v-card-title>
                <v-card-actions>
                    <v-spacer></v-spacer>
                    <v-btn color="blue-darken-1" variant="text" @click="closeDelete">Отмена</v-btn>
                    <v-btn color="blue-darken-1" variant="text" @click="deleteConfirm">Удалить</v-btn>
                    <v-spacer></v-spacer>
                </v-card-actions>
            </v-card>
        </v-dialog>
    </v-navigation-drawer>
</template>

<script setup lang="ts">

import { poligonTypes } from '~/assets/settings';
import { PoligonItem, getBooleanPointInPolygon } from '~/assets/poligons';
import { postData } from '~/assets/apiPost';
import * as turf from '@turf/turf';

const emit = defineEmits<{
    (e: 'setState', state: number): void
}>();

const props     = defineProps(['height']);
const model     = defineModel();


const dialogAdd         = ref(false);
const dialogDelete      = ref(false);
const editabelPoligon   = ref(new PoligonItem());
const parentsList       = ref([{ id: 0, type: 'country', name: "Россия" }]);
const parentStack       = ref([]);
const curParentId       = ref(0);
const stacParentAdd     = ref(true);
const headers = [
    { title: '#', align: 'end', key: 'id' },
    { title: 'Название', align: 'end', key: 'name' },
    { title: '', align: 'end', key: 'actions' }
];

const store         = useStore();
const plgnData      = store.plgn_meta.map(i => Object.assign({}, i)) || [];//usePoligons().value.map(i => Object.assign({}, i));
const plgnCoordList = store.plgn_coordinates.map(i => Object.assign({}, i)) || []; //useCoordList().value.map(i => Object.assign({}, i));

editabelPoligon.value.type = poligonTypes[1].type;

const parentCrumbs = computed(() => {
    return parentStack.value.map((it:PoligonItem) => (it.name));
});

// watch(editabelPoligon.value, (val, old) => {
//     console.log('val.coordinates: ', val.coordinates[0], 'old.coordinates: ', old.coordinates)
//     if(val.coordinates !== old.coordinates){
//         if (val.coordinates.length > 0){
//             let features = turf.points(val.coordinates[0]);
//             let center = turf.center(features);
//             console.log('turf.center: ', center );
//             if (!!center.geometry && !!center.geometry.coordinates){
//                 val.lon = center.geometry.coordinates[0];
//                 val.lat = center.geometry.coordinates[1];
//             }
//         }
//     }
// });

onMounted(() => {    
    refreshParentList();
    //console.log('Poligons onMounted editabelPoligon.value: ',editabelPoligon.value);
    console.log('Poligons onMounted plgnData.value: ', plgnData);
    console.log('Poligons onMounted plgnCoordList.value: ', plgnCoordList);
    if (parentStack.value.length > 0) {
        curParentId.value = parentStack.value[parentStack.value.length - 1].id;
    }
});

const refreshParentList = () => {
    console.log('refreshParentList plgnData: ', plgnData);

    if (!!plgnData && plgnData.length > 0){
        let poligons = plgnData.filter(it => it.parentId === curParentId.value);
        parentsList.value = poligons;
        if (!!parentsList.value[0]) {
            editabelPoligon.value.parentId = parentsList.value[0].id;
            curParentId.value = parentsList.value[0].id;
        }
    } 
    else {
        console.log("refreshParentList Нет данных");
    }
}

/*нужно разнести по функциям stackAdd и т.д.*/

const addParent = () => {
    const poligon = parentsList.value.find(it => it.id === editabelPoligon.value.parentId);
    curParentId.value = editabelPoligon.value.parentId;
    parentStack.value.push(poligon);
    refreshParentList();
}

const delParent = () => {
    //parentStack.value.splice((parentStack.value.length - 1), 1);
    const poligon = parentStack.value.pop();
    curParentId.value = parentStack.value.length > 0 ? parentStack.value[parentStack.value.length - 1].id : 0;
    refreshParentList();
    
}
const poligons = ref([]);

const closeEditDialog = () => {
    dialogAdd.value = false;
};
const savePoligon = () => {
    //console.log([Object.assign({ mode: "set", action: 'poligon' }, editabelPoligon.value)]);
    postData([{ mode: "set", action: 'poligon', data: editabelPoligon.value }]).then((data) => {        
        console.log(data); // JSON data parsed by `response.json()` call
    });

};
const closeDelete = () => {};
const deleteConfirm = () => {};


</script>