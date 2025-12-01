<template>
    <v-card v-if="treeData.length > 0" class="position-absolute ma-3" style="z-index: 100; top: 40px;">        
        <v-card-title>{{ treeData[0].title }} <b>({{ treeData[0].summ.toLocaleString()}} р.)</b></v-card-title>
        <v-card-text>
            <tree-list 
                v-if="!!treeData[0].children && treeData[0].children.length > 0" 
                :tree-data="treeData[0].children" 
                @showArea="showArea" 
                :height="$props.height" class="ms-3"/>
        </v-card-text>
    </v-card>
</template>
<script setup lang="ts">
const props = defineProps(['treeData', 'height']);
const emit = defineEmits<{ e: 'showArea' }>();
const showArea = (treeElement) => {
    emit('showArea', treeElement);
}
</script>