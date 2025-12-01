<template>
    <ul v-if="treeData.length > 0" :style="listStyle" class="tree-data">
        <li v-for="item in treeData" class="ms-3">
            <span><a @click="showArea(item)" href="#">{{ item.title }}</a> <b>({{ item.summ.toLocaleString() }} р.)</b></span>
            <tree-list v-if="!!item.children && item.children.length > 0" :tree-data="item.children"
                @showArea="showArea" />
        </li>
    </ul>
</template>
<script setup lang="ts">

const props = defineProps(['treeData', 'height']);
const emit = defineEmits<{ e: 'showArea' }>();
const showArea = treeElement => { emit('showArea', treeElement) }
const listStyle =  computed(
    () => (!!props.height ? {'max-height': (props.height-130) + 'px'} : null)
)

</script>

<style>
    .tree-data {
        overflow-y: auto;
        list-style-type: none;
    }
</style>