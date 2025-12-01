<template>
    <v-navigation-drawer v-model="model" width="500" :location="$vuetify.display.mobile ? 'bottom' : undefined"
        temporary>
        <v-card>
            <v-card-text>
                <v-data-table-virtual :headers="headers" :items="dataJSON" :height="height-50" fixed-header
                    density="compact">
                    <template v-slot:item.address="{ item }">
                        {{ item.address }} ({{ item.status }})
                    </template>
                    <template v-slot:item.actions="{ item }">
                        <div class="d-flex">
                            <v-icon class="me-2" @click="editItem(item)">
                                mdi-pencil
                            </v-icon>
                            <v-icon class="me-2" @click="deleteItem(item)">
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
                    Загрузка файла с адресами
                    <v-spacer></v-spacer>
                    <v-btn icon="mdi-close" variant="text" @click="model = false" size="small"></v-btn>
                </div>
            </template>
            <template v-slot:actions>
                <small>
                    <input type="file" ref="filecsv" @change="getFile" class="d-block ms-3">
                </small>
                <v-spacer></v-spacer>
                <v-btn @click="clearListConfirm = true" :disabled="dataJSON.length === 0">очистить</v-btn>
                <v-btn @click="go" :disabled="dataJSON.length === 0" variant="tonal"
                    density="compact">обработать</v-btn>
                <!-- <v-btn @click="go_alt" :disabled="dataJSON.length === 0" variant="tonal"
                    density="compact">обработать</v-btn> -->
            </template>
            <v-overlay v-model=" overlay" class="align-center justify-center" contained>
                <v-progress-circular :model-value="markerProgress" :rotate="360" :size="100" :width="15"
                    color="blue-grey-darken-3">
                    {{ markerProgress }}
                </v-progress-circular>
            </v-overlay>
        </v-card>
        <v-dialog v-model="dialog">
            <v-card class="mx-auto" title="Изменить значения">
                <template v-slot:text>
                    <v-form>
                        <v-row>
                            <v-col>
                                <v-text-field v-model="editedItem.contract" label="Счёт" density="compact"
                                    variant="outlined"></v-text-field>
                            </v-col>
                            <v-col>
                                <v-text-field v-model="editedItem.summ" label="Сумма" density="compact"
                                    variant="outlined"></v-text-field>
                            </v-col>
                        </v-row>
                        <v-row>
                            <v-col>
                                <v-textarea v-model="editedItem.address" label="Адрес" density="compact"
                                    variant="outlined"></v-textarea>
                            </v-col>
                        </v-row>
                    </v-form>
                </template>
                <template v-slot:actions>
                    <v-spacer></v-spacer>
                    <v-btn @click="closeEditDialog()">отмена</v-btn>
                    <v-btn @click="saveDataRow()">сохранить</v-btn>
                </template>
            </v-card>
        </v-dialog>
        <v-dialog v-model="dialogDelete" max-width="300px">
            <v-card>
                <v-card-title class="text-h5">Удалить этот адрес?</v-card-title>
                <v-card-actions>
                    <v-spacer></v-spacer>
                    <v-btn color="blue-darken-1" variant="text" @click="closeDelete">Отмена</v-btn>
                    <v-btn color="blue-darken-1" variant="text" @click="deleteItemConfirm">Удалить</v-btn>
                    <v-spacer></v-spacer>
                </v-card-actions>
            </v-card>
        </v-dialog>
        <v-dialog v-model="clearListConfirm" max-width="300px">
            <v-card>
                <v-card-title class="text-h5">Очистить список?</v-card-title>
                <v-card-actions>
                    <v-spacer></v-spacer>
                    <v-btn color="blue-darken-1" variant="text" @click="clearListConfirm = false">Отмена</v-btn>
                    <v-btn color="blue-darken-1" variant="text" @click="clearList">Очистить</v-btn>
                    <v-spacer></v-spacer>
                </v-card-actions>
            </v-card>
        </v-dialog>
    </v-navigation-drawer>
</template>
<script setup lang="ts">

type DataRow = {
    contract: number;
    summ: number;
    address: string;
    status: number;
    actions: any;
}

import type { LngLat, YMap } from '@yandex/ymaps3-types';
import { PointItem, RawPointItem, getBooleanPointInPolygon } from '~/assets/poligons';

const store             = useStore();
const plgnData          = store.plgn_meta || [];//usePoligons().value.map(i => Object.assign({}, i));
const plgnCoordList     = store.plgn_coordinates|| []; //useCoordList().value.map(i => Object.assign({}, i));
// const regions           = plgnData.filter(it => it.type === 'region');
// const cities            = plgnData.filter(it => it.type === 'settlement');
// const districts         = plgnData.filter(it => it.type === 'districts');
// const mic_distr         = plgnData.filter(it => it.type === 'mic_distr');
const dataCsv           = ref('');
const dataJSON          = ref([]);
const load              = ref(false);
const idx               = ref(0);
const dialog            = ref(false);
const dialogDelete      = ref(false);
//const markerProgress = ref(0);
const defaultItem       = { contract: 0, summ: 0, address: '', status: 0, actions: null };
const editedItem        = shallowRef(Object.assign({}, defaultItem));
const editedIndex       = ref(0);
const overlay           = ref(false);
const clearListConfirm  = ref(false);
let deletedIndex        = null;
const rgxp              = plgnData.filter(p => p.reg_exp.length > 0).map(p => ({ id: p.id, parentId: p.parentId, reg_exp: p.reg_exp.map(rx => new RegExp(rx, "gi")) }));
const filecsv           = ref('filecsv');
const model             = defineModel()
const props             = defineProps(['height', 'drawer']);
const emit              = defineEmits<{
    (e: 'setPoint', point: PointItem): void,
    (e: 'setState', state: number): void
}>()

const headers = [
    { title: 'Сумма', align: 'end', key: 'summ' },
    { title: 'Адрес', align: 'end', key: 'address' },
    { title: '', align: 'end', key: 'actions' }
];

watch(dataCsv, async (newVal, oldVal) => {
    const rows = newVal.split("\n");
    dataJSON.value = rows.filter(r => r !== ";;")
        .map(r => {
            //console.log('r !== ";;": ',(r !== ";;"),'; r: ',r);
            const [contract, summ, address] = r.split(";");               
            return { contract, summ, address, status: 0 };
        })
        .filter(rO => !!rO.contract && !!rO.summ && !!rO.address)
        .map(r => { r.summ = Number(r.summ.replace(",", ".").replaceAll(/\s?/gi, "")); return r });
});

const go = async () => {
    idx.value = 1;
    overlay.value = true;
    let item:DataRow = Object.assign({}, defaultItem);
    do{
        item = dataJSON.value.filter(it => it.status === 0)[0];
        if (item !== undefined && item.address !== undefined){
            const cObj = await detectPointAlt(item);
            if(!!cObj){
                item.status = 1;
                emit('setPoint', cObj);
            }
            else{
                item.status = 2;
            }
        }
        idx.value++;
    }
    while (item !== undefined && item.address !== undefined)
    overlay.value = false;
    // searchInYandex();
};

const clearList = () => {
    idx.value = 0;
    dataJSON.value = [];
    dataCsv.value = '';
    deletedIndex = null;
    closeEditDialog();
    filecsv.value.value = null;
    clearListConfirm.value = false;
}


// const getBooleanPointInPolygon = (polygon: LngLat[][], point: LngLat): boolean => {
//     const pt = turf.point(point);
//     const poly = turf.polygon(polygon);
//     return turf.booleanPointInPolygon(pt, poly);
// };

type itemObject = { id: number, parentId: number } | undefined;

const strRecDetect = (address: string, parentId: number = 0, collector: [itemObject]):itemObject => {
    const item = rgxp.find(p => p.parentId === parentId && p.reg_exp.length > 0 && p.reg_exp.some(_rxp => {
        const rxp = new RegExp(_rxp);
        const ret = rxp.test(address);
        const exec = null;
        //console.log('rxp: ', rxp, '; rxp.test(', address, '): ', ret, '; exec: ', exec);
        return ret
    }));
    if(!!item && !!item.id){
        collector.push({id: item.id, parentId: item.parentId});
        let _item = strRecDetect(address, item.id, collector);
        if (!!_item && !!_item.id){
            return _item;
        }
    }
    return item;
}

const polRecDetect = (coordinates: [], parentId: number = 0, collector: [itemObject]): itemObject => {
    //console.log('polRecDetect coordinates: ', coordinates, '; parentId: ', parentId, '; collector: ', collector);
    const item = plgnCoordList.find(p => p.parentId === parentId && getBooleanPointInPolygon(p.coordinates, coordinates));
    if (!!item && !!item.id){
        const { id, parentId } = item;
        const itObj = { id, parentId };
        collector.push(itObj);
        const _itObj: itemObject = polRecDetect(coordinates, id, collector);
        if(!!_itObj && !!_itObj.id){
            return _itObj;
        }
        return itObj;
    }
}

const detectPointAlt = async function (rowPoint: DataRow) {
    if (rowPoint === undefined) return null;
    const address = new String(" " + rowPoint.address).toLowerCase().replaceAll(",", " ") + " ";
    //console.log('detectPoint address: ',address);
    let yandex = [];
    try {
        yandex = await ymaps3.search({
            text: address,
            //type: ['toponyms'],
            strictBounds: true,
            //center: [61.367824, 55.153961],
            bounds: [[61.643, 58.019], [52.62, 66.09]],
            //bounds: map.value?.bounds,
        });
    }
    catch (err) {
        console.error('ymaps3.search error: ', err);
    }

    //const newItemRow = Object.assign({ properties: {}, region: 0, city: 0, coordinates: [] }, defaultItem, rowPoint);
    //console.log(address,': yandex[0].properties: ', yandex[0].properties);
    if (!!yandex && !!yandex[0] && !!yandex[0].geometry && yandex[0].properties) {
        const { geometry, properties } = yandex[0];
        if (!!properties){
            const { name, description } = properties;
            if (!!geometry) {
                const { coordinates } = geometry;
                if (!!coordinates && !!properties) {
                    const collector = [];
                    const detResult = strRecDetect(description, 0, collector);
                    //console.log('detResult: ', detResult, 'collector: ', collector);
                    if (!!detResult && !!detResult.id) {
                        //const polCollector = [];
                        //console.log('detResult: ', detResult);
                        const detPolResult = polRecDetect(coordinates, detResult.id, collector);
                        //console.log('detPolResult: ', detPolResult, 'polCollector: ', collector);
                        const PointObject = new RawPointItem();
                        PointObject.id = idx.value;
                        PointObject.parentId = collector[collector.length-1].id;
                        PointObject.coordinates = coordinates;
                        PointObject.address = `${name} (${description})`;                        
                        PointObject.properties = properties;
                        PointObject.contract = rowPoint.contract;
                        PointObject.parentColl = collector;
                        PointObject.summ = rowPoint.summ;
                        return PointObject;
                    }
                }
            }
        }
    }
    else {
        console.log('not data 2');
        //dataJSON.value.splice(index, 1);
    }
    return false;
}

const oneDetectPoint = (row) => {
    const data = detectPoint(row);
    //console.log('oneDetectPoint: ', data);
}

const one = computed(() => dataJSON.value.length / 100 || 1);
const markerProgress = computed(() => Math.floor(idx.value / one.value) || 0);

watch(markerProgress, async (newVal, oldVal) => {
    emit('setState', newVal);
});



function printFile(file: any) {
    var reader = new FileReader();
    reader.onload = function (evt) {
        //console.log(evt.target.result);
        dataCsv.value = evt.target.result;
        load.value = false;
    };
    reader.readAsText(file);
}

const getFile = (event: Event) => {
    //console.log('getFile event: ', event);
    load.value = true;
    printFile(event.target.files[0]);
}

const editItem = (item: DataRow) => {
    editedIndex.value = dataJSON.value.indexOf(item);
    editedItem.value = Object.assign({}, item);
    dialog.value = true;
}

const saveDataRow = () => {
    dataJSON.value[editedIndex.value] = Object.assign(dataJSON.value[editedIndex.value], editedItem.value, { status: 2 });
    closeEditDialog();
}

const closeEditDialog = () => {
    dialog.value = false;
    editedIndex.value = 0;
    editedItem.value = Object.assign({}, defaultItem);
}

const deleteItem = (item) => {
    deletedIndex = dataJSON.value.indexOf(item);
    dialogDelete.value = true;
}

const closeDelete = () => {
    deletedIndex = null;
    dialogDelete.value = false;
}

const deleteItemConfirm = () => {
    dataJSON.value.splice(deletedIndex, 1);
    deletedIndex = null;
    dialogDelete.value = false;
}

</script>