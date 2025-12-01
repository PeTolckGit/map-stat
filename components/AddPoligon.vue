<template>
    <v-navigation-drawer v-model="model" width="600" :location="$vuetify.display.mobile ? 'bottom' : 'right'" temporary>
        <v-card :title="!!editablePoligon.id ? 'Редактировать полигон' : 'Добавить полигон'">
            <template v-slot:text>
                <v-form>
                    <v-row>
                        <v-col>
                            <v-card>
                                <v-card-text>
                                    <v-chip v-for="(plgn, i) in parentStack" :text="plgn.name" filter density="compact"
                                        :closable="parentStack.length === i+1" @click:close="deleteParentItem(plgn.id)"
                                        class="mr-1 mb-1">
                                    </v-chip>
                                    <hr v-if="parentList.length > 0 && parentStack.length > 0" class="mt-3 mb-3" />
                                    <v-chip v-for="plgn in parentList" :text="plgn.name" variant="outlined" filter
                                        density="compact" @click="parentStack.push(plgn); detectParentId()" class="mr-1 mb-1">
                                    </v-chip>
                                    <hr />
                                    ParentID: {{ editablePoligon.parentId }}
                                </v-card-text>
                                <v-card-actions v-if="parentList.length > 0">
                                    <v-btn v-if="editablePoligon.coordinates[0].length > 0" variant="text"
                                        density="compact" class="mt-4" size="small" @click="parentStack = [];detectParent(editablePoligon.center, 0, parentStack)">
                                        определить
                                    </v-btn>
                                </v-card-actions>
                            </v-card>
                        </v-col>
                    </v-row>
                    <v-row>
                        <v-col>
                            <v-textarea v-model="editablePoligon.osm" label="OSM" density="compact"
                                variant="outlined"></v-textarea>
                        </v-col>
                    </v-row>
                    <v-row>
                        <v-col>
                            <v-textarea v-model="editablePoligon.ya" label="YaMap" density="compact"
                                variant="outlined"></v-textarea>
                        </v-col>
                    </v-row>
                    <v-row>
                        <v-col>
                            <v-text-field v-model="editablePoligon.name" label="название" density="compact"
                                variant="outlined">
                            </v-text-field>
                        </v-col>
                    </v-row>
                    <v-row>
                        <v-col>
                            <v-text-field v-model="editablePoligon.lon" label="центр долгота" density="compact"
                                variant="outlined"></v-text-field>
                        </v-col>
                        <v-col>
                            <v-text-field v-model="editablePoligon.lat" label="центр широта" density="compact"
                                variant="outlined"></v-text-field>
                        </v-col>
                    </v-row>
                    <v-row>
                        <v-col>
                            <v-slider v-model="editablePoligon.size"
                                @update:modelValue="emit('showPoligon', editablePoligon)" :max="20" :min="5" :step="0.5"
                                thumb-label density="compact" label="zoom"></v-slider>
                        </v-col>
                    </v-row>
                    <v-row>
                        <v-col>
                            <v-textarea v-model="fieldCoordinates" label="координаты" density="compact"
                                variant="outlined"></v-textarea>
                        </v-col>
                    </v-row>
                </v-form>
            </template>
            <template v-slot:actions>
                <v-spacer></v-spacer>
                <v-btn @click="closeEditDialog">отмена</v-btn>
                <v-btn v-if="editablePoligon.coordinates[0].length > 0 && editablePoligon.center[0] !== 0" @click="savePoligon">сохранить</v-btn>
            </template>
        </v-card>
    </v-navigation-drawer>
</template>

<script setup lang="ts">

import { poligonTypes } from '~/assets/settings';
import { PoligonItem, getBooleanPointInPolygon, CoordItem } from '~/assets/poligons';
import { postData } from '~/assets/apiPost';
import * as turf from '@turf/turf';

const emit = defineEmits<{
    (e: 'setState', state: number): void,
    (e: 'addPoligon', poligon: PoligonItem): void,
    (e: 'editablePoligon', poligon: PoligonItem): void,
    (e: 'showPoligon', poligon: PoligonItem): void
}>();

const store         = useStore();
const props         = defineProps(['height', 'poligonItem', 'plgnData', 'plgnCoordList']);
const model         = defineModel();
const toast         = useToast();
const changed       = ref(false);
const parentStack   = ref([]);
const editablePoligon = ref(new PoligonItem());
const editableFlag  = ref(false);
editablePoligon.value.type = poligonTypes[1].type;

const parentList = computed(() => {
    const list = props.plgnData.filter(p => {
        return p.parentId === editablePoligon.value.parentId;
    });
    return list;
});

editablePoligon.value.osmAddHook = (item) => {
    console.log('osmAddHook: ',item);
    emit('showPoligon', item);
}

const fieldCoordinates = computed({
    get() {
        return JSON.stringify(editablePoligon.value.coordinates);
    },
    // setter
    set(newValue) {        
        editablePoligon.value.coordinates = JSON.parse(newValue);
        emit('showPoligon', editablePoligon.value);
    }
});

const detectParentId = () => {
    editablePoligon.value.parentId = parentStack.value.length > 0 ? parentStack.value[parentStack.value.length - 1].id : 0;
}

const deleteParentItem = (id) => {
    const idx = parentStack.value.findIndex(it => it.id === id);
    if (idx > -1) parentStack.value.splice(idx, 1);
    detectParentId();
}

watch(() => store.plgn_meta, (val) => { console.log('plgn_meta')})

// watch(() => props.plgnData, val => { plgnData.value = val.map(i => Object.assign({}, i)); console.log('props.plgnData: ',val); });

// watch(() => props.plgnCoordList, val => { plgnCoordList = val.map(i => Object.assign({}, i)); console.log('props.plgnCoordList: ', val); });

watch(() => props.poligonItem, val => { 
    editablePoligon.value = Object.assign(new PoligonItem(), val); 
    editableFlag.value = true 
    //console.log('watch poligonItem: ',typeof(val.coordinates));
    if (typeof (val.coordinates) === 'string'){
        editablePoligon.value.coordinates = JSON.parse(val.coordinates);
    }
    let parentId = val.parentId;
    let plgn = null;
    parentStack.value = [];
    do {
        plgn = props.plgnData.find(p => p.id === parentId);        
        if(!!plgn){
            parentStack.value.unshift(plgn);
            parentId = plgn.parentId;
            console.log('parentId: ',parentId);
        }
    }
    while(!!plgn);
});

watch(parentStack.value, (val) => {
    //console.log('watch parentStack: ',val);
    detectParentId();
});

const closeEditDialog = () => {
    if(!changed)
        model.value = false;
};

const detectParent = (center:[] = [], parentId:number = 0, collector:[] = []) => {     
    const plgnCObj = props.plgnCoordList.find(pc => {
        if(pc.parentId === parentId){
            const parentPoligon = turf.polygon(pc.coordinates);
            const poligon = turf.point(center);
            const res = turf.booleanContains(parentPoligon, poligon);
            //console.log('pc.id: ', pc.id, '; ', res);
            return res;
        }
        else return false;
    });
    if (!!plgnCObj && !!plgnCObj.coordinates) {
        console.log('plgnCObj1: ', plgnCObj);
        const plgn = props.plgnData.find(pd => pd.id === plgnCObj.id);
            if(!!plgn){
                collector.push(plgn);
                detectParent(center, plgnCObj.id, collector);
            }
    }
    detectParentId();
}

const savePoligon = () => {
    if(editablePoligon.value.coordinates[0].length > 0 && editablePoligon.value.center[0] !== 0)
        postData([{ mode: "set", action: 'poligon', data: editablePoligon.value }]).then(({ poligon }) => {
            if (!!poligon && !!poligon.result && poligon.result === 'success') {
                const toastMsg = !!editablePoligon.value.id ?
                    { title: "", message: "Данные полигона изменены", position: "topCenter" } :
                    { title: "", message: "Полигон добавлен", position: "topCenter" };
                editablePoligon.value = new PoligonItem();
                editablePoligon.value.type = poligonTypes[1].type;
                toast.success(toastMsg);
            }
            console.log(poligon); // JSON data parsed by `response.json()` call
        });

};
</script>