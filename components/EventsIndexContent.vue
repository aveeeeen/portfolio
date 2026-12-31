<script setup lang="ts">
import EventCard from './organisms/EventCard.vue';
import EvnetCardSkelton from './organisms/EvnetCardSkelton.vue';
import { type ListEventResult } from "../server/service/event.service.types"
import { partitionEventsByVisitTime } from '../composables/useEventSections';

const isShowTags = ref(false);
const isMenuShown = ref(true);
const router = useRouter();
const route = useRoute();

const page = computed(() => route.query.page ? String(route.query.page) : "1");
const tags = computed(() => route.query.tags ? route.query.tags.toString().split(",").map(tag => `&tags=${tag}`).join("") : "");
const keyword = computed(() => route.query.keyword ? `&keyword=${route.query.keyword}` : "");
const queryparam = computed(() => `?page=${page.value}${tags.value}${keyword.value}`);

const pagination = useFetch(() => `/api/event/pagination`, { method: "get" });
const eventList = useFetch<ListEventResult[]>(() => `/api/event/list-events${queryparam.value}`, { method: "get" });

const events = computed(() => eventList.data.value ?? [])

const nuxtApp = useNuxtApp();
const visitedAt = useState<number>('events-visited-at', () => Date.now());
if (import.meta.client && !nuxtApp.isHydrating) {
  visitedAt.value = Date.now();
}
onMounted(() => {
  visitedAt.value = Date.now();
});

const currentPage = computed(() => {
  const parsed = Number(page.value);
  return Number.isFinite(parsed) && parsed >= 1 ? parsed : 1;
});

const eventSections = computed(() =>
  partitionEventsByVisitTime(events.value, visitedAt.value, currentPage.value)
);

watch(() => eventList.error.value, (err) => {
  if (err) {
    console.error(err);
  }
});

watch(() => eventList.status.value, (status) => {
  if (status === "error" && (route.query.page || route.query.tags || route.query.keyword)) {
    router.push("/events");
  }
});

function getNextContent() {
  if (Number(page.value) >= (pagination.data.value?.totalPages ?? 1)) return;
  router.push({
    path: '/events',
    query: {
      ...route.query,
      page: Number(page.value) + 1
    }
  });
}

function getPrevContent() {
  if (Number(page.value) <= 1) return;
  router.push({
    path: '/events',
    query: {
      ...route.query,
      page: Number(page.value) - 1
    }
  });
}

watch(isMenuShown, () => {
  if (!isMenuShown.value) {
    isShowTags.value = false;
  }
});
</script>

<template>
  <div class="center- flex-vert width-guard"
    @click="isMenuShown = isMenuShown = isMenuShown ? !isMenuShown : isMenuShown">
    <div class="content-box">
      <h1>Events</h1>
      <Border></Border>
      <p>new → old</p>
      <Border class="no-bottom"></Border>

      <div class="flex-vert article-list">
        <template v-if="eventList.status.value === 'pending' || !eventList.data.value">
          <EvnetCardSkelton v-for="i in 5" :key="i" />
        </template>
        <template v-else>
          <template v-if="eventSections.shouldShowSections">
            <section v-if="eventSections.upcomingEvents.length > 0"
              class="flex-vert event-section event-section--upcoming">
              <h1>Upcoming</h1>
              <Border></Border>
              <EventCard v-for="event in eventSections.upcomingEvents" :key="event.id" :id="event.id"
                :title="event.title" :date="event.date" :image-url="event.imageUrl" :venue="event.venue">
              </EventCard>
            </section>
            <section v-if="eventSections.previousEvents.length > 0"
              class="flex-vert event-section event-section--previous">
              <h1>Previous Events</h1>
              <Border></Border>
              <EventCard v-for="event in eventSections.previousEvents" :key="event.id" :id="event.id"
                :title="event.title" :date="event.date" :image-url="event.imageUrl" :venue="event.venue">
              </EventCard>
            </section>
          </template>
          <template v-else>
            <EventCard v-for="event in events" :key="event.id" :id="event.id" :title="event.title" :date="event.date"
              :image-url="event.imageUrl" :venue="event.venue">
            </EventCard>
          </template>
        </template>
      </div>
      <div class="center--">
        <div class="page-selector">
          <div class="selector-flex center-">
            <button class="" @click="getPrevContent()">back</button>
            <p class="page-num">{{ `${page} / ${pagination.data.value?.totalPages}` }}</p>
            <button class="" @click="getNextContent()">next</button>
          </div>
        </div>
      </div>
    </div>
    <div class="bottom"></div>
  </div>
  <Footer></Footer>
  <Nav :close="isMenuShown" @isclose="(e) => (isMenuShown = e)">
    <Menu></Menu>
  </Nav>
</template>

<style scoped>
button:hover {
  color: white;
  display: inline;
  background-color: #0014FE;
}

button {
  font-size: 1rem;
  display: inline;
  color: var(--text-color-a);
  text-decoration: none;
  background: none;
  background-color: transparent;
  border: none;
}


ul {
  padding-left: 20px;
  display: block;
}

h2 {
  text-decoration: none;
  font-size: 2rem;
}

.page-selector {
  position: relative;
}

.page-selector div {
  margin: 5px;
}

.selector-flex {
  display: flex;
  flex-direction: row;
  gap: 30px;
}

.tags {
  max-width: 300px;
  max-height: 250px;
  min-width: 100px;
  overflow-x: scroll;
}

.tag-list {
  list-style: none;
}

.article-list {
  max-width: 800px;
  min-height: 80svh;
}

.event-section {
  width: 100%;
  box-sizing: border-box;
}

.event-section+.event-section {
  margin-top: var(--space-l);
}

.event-section--upcoming {
  width: 100%;
  border-left: solid #0014FE 16px;
}

.section-heading {
  padding-bottom: var(--space-xs);
}

.event-section--upcoming h1 {
  margin-top: 32px;
}

.event-section--upcoming>h1 {
  padding-left: 4px;
}

.event-section--previous .section-heading {
  border-bottom: 2px solid var(--text-color);
}

.no-bottom {
  margin-bottom: 0px;
}

@media (max-width: 800px) {
  .event-section--upcoming {
    padding: var(--space-s);
  }
}
</style>
