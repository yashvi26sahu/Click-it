
const CACHE_NAME = "click-it-v2";

const ASSETS = [
    "./",
    "./index.html",
    "./style.css",
    "./script.js",
    "./manifest.json",
    "./logo.jpg"
];


// Install service worker
self.addEventListener("install", (event) => {

    event.waitUntil(

        caches.open(CACHE_NAME).then((cache) => {

            return cache.addAll(ASSETS);

        })

    );

    self.skipWaiting();

});


// Activate service worker
self.addEventListener("activate", (event) => {

    event.waitUntil(

        caches.keys().then((cacheNames) => {

            return Promise.all(

                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))

            );

        })

    );

    self.clients.claim();

});


// Fetch cached resources
self.addEventListener("fetch", (event) => {

    if (event.request.method !== "GET") {
        return;
    }

    const url = new URL(event.request.url);

    // Handle only same-origin requests
    if (url.origin !== self.location.origin) {
        return;
    }

    event.respondWith(

        caches.match(event.request).then((cachedResponse) => {

            if (cachedResponse) {
                return cachedResponse;
            }

            return fetch(event.request).then((networkResponse) => {

                if (
                    networkResponse &&
                    networkResponse.status === 200
                ) {

                    const responseClone =
                        networkResponse.clone();

                    caches.open(CACHE_NAME).then((cache) => {

                        cache.put(
                            event.request,
                            responseClone
                        );

                    });

                }

                return networkResponse;

            }).catch(() => {

                if (event.request.mode === "navigate") {

                    return caches.match("./index.html");

                }

                return Response.error();

            });

        })

    );

});
