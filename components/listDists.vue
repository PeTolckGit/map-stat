<template>
    <ul v-if="dists.length > 0" style="list-style-type: none;">
        <li v-for="dist in dists" class="ml-4">{{ dist.name }}</li>
    </ul>
</template>
<script setup lang="ts">
const props = defineProps(['dists']);
</script>