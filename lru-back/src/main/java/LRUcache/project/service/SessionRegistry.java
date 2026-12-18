package LRUcache.project.service;

import LRUcache.project.core.LRUcache;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

// Stores an LRUcache for each visitor. Sessions are also managed using an LRU policy:
// when the limit is exceeded, the least recently used session is evicted

// We use Java's built-in LinkedHashMap here; the manual implementation
// of the algorithm remains in the LRUcache class.
@Component
public class SessionRegistry {

    public static final int DEFAULT_MAX_SESSIONS = 500;
    public static final int CACHE_CAPACITY = 5;

    private final Map<String, LRUcache> sessions;

    public SessionRegistry() {
        this(DEFAULT_MAX_SESSIONS);
    }

    public SessionRegistry(int maxSessions) {
        // accessOrder = true: each get() moves the session to the end (most recently used)
        this.sessions = new LinkedHashMap<>(16, 0.75f, true) {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, LRUcache> eldest) {
                return size() > maxSessions;
            }
        };
    }

    public synchronized LRUcache cacheFor(String sessionId) {
        return sessions.computeIfAbsent(sessionId, id -> new LRUcache(CACHE_CAPACITY));
    }

    public synchronized int sessionCount() {
        return sessions.size();
    }
}
