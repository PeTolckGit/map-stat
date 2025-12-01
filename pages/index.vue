<template>
    <v-toolbar>
        <v-toolbar-title>{{ adminState }}
            Мониторинг заказов
            <v-btn @click="drawer = true" :loading="stateProgress > 0 && stateProgress < 100">
                Загрузить CSV
                <template v-slot:loader>
                    <span>обработка {{ stateProgress }} %</span>
                </template>
            </v-btn>
        </v-toolbar-title>
    </v-toolbar>
    <v-card v-if="!!plgnData && plgnData.length > 0 && !!plgnCoordList && plgnCoordList.length > 0">
        <v-layout>
            <load-file @set-point="setPoint" @set-state="setState" :height="height + heightCorrect" v-model="drawer" />
            <poligons  v-if="!!plgnData && plgnData !== null && plgnData.length > 0" :height="height + heightCorrect" v-model="poligonsDrawer"/>
            <v-main :height="height+heightCorrect">
                <map-block :height="height+ heightCorrect" :point-collection="pointCollection" />
            </v-main>
        </v-layout>
    </v-card>
</template>

<script setup lang="ts">
import { useWindowSize } from '@vueuse/core';
import { RawPointItem } from '~/assets/poligons';
import { poligonsEditPasswd, apiHost } from '~/assets/settings';

const plgnData          = ref([]);
const plgnCoordList     = ref([]);

const { width, height } = useWindowSize();
const route             = useRoute();
const router            = useRouter();
const heightCorrect     = -70;
const drawer            = ref(true);
const poligonsDrawer    = ref(false);
const stateProgress     = ref(0);


const { data, pending, error } = useAsyncData('postAsyncData', async () => await $fetch(apiHost, {
    method: 'POST',
    headers: { 'Content-Type':'application/json; charset=UTF-8' },
    body: [{ mode: "get", action: 'plgn_meta' }, { mode: "get", action: 'plgn_coordinates' }]
    })
)

const store = useStore();

watch(data, (val) => {
    store.setPlgnData(val);
    const { plgn_meta, plgn_coordinates } = val;
    plgnData.value = plgn_meta;
    plgnCoordList.value = plgn_coordinates;
})
const { adminState } = useAsyncData('hashParser', async () => {
    if (window.location.search !== '') {
        //window.history.replaceState({}, document.title, "/");
    }
    // const adminState = window.location.hash.replace('#', '');
    // if (adminState === poligonsEditPasswd) {
    //     showPoligons.value = true;
    // }
    // console.log('adminState1: ', adminState);
    return adminState;
})

// watch(route, (val) => {
//     console.log('route: ',val.hash);
//     if (!!val.hash){
//         if (val.hash === '#'+poligonsEditPasswd){
//             showPoligons.value = true;
//         }
//     }
// });


onMounted(() => {
    // const adminState = window.location.hash.replace('#', '');
    //console.log('router: ', router);
});

watch(height, (val, old) => {
    //console.log('height: ',val);
});

const pointHeaders = [
    { title: 'Счёт', align: 'start', key: 'contract' },
    { title: 'Сумма', align: 'end', key: 'summ' },
    { title: 'Адрес', align: 'end', key: 'address' },
    { title: 'Регион', align: 'end', key: 'regionName' },
    { title: 'Город', align: 'end', key: 'cityName' },
    { title: 'Район', align: 'end', key: 'districtName' }
];

const pointCollection = ref([]);

const setPoint = (data: RawPointItem) => {
    pointCollection.value.push(data);
    //console.log('setPoint: ',data);
}

const setState = (state: number) => {
    stateProgress.value = state;
    //console.log('setState: ', state);
}

</script>

<style>
.yandex-container {
    height: 400px;
}
</style>