package LRUcache.project.service;

import LRUcache.project.core.LRUcache;
import LRUcache.project.dto.CacheEntryDTO;
import LRUcache.project.dto.CacheStateDTO;
import LRUcache.project.exceptions.InvalidKeyException;
import LRUcache.project.exceptions.InvalidSessionException;
import LRUcache.project.exceptions.InvalidValueException;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;


@Service
public class CacheService {

    private final SessionRegistry sessions;

    public CacheService(SessionRegistry sessions){
        this.sessions = sessions;
    }

    // Each visitor has their own cache. The operation and the state read run
    // locked on the session's cache, because LRUcache is not thread-safe.
    private LRUcache cacheFor(String sessionId) {
        if (!sessionValid(sessionId)) {
            throw new InvalidSessionException();
        }
        return sessions.cacheFor(sessionId);
    }

    private boolean sessionValid(String sessionId) {
        if (sessionId == null) return false;
        try {
            return UUID.fromString(sessionId).toString().equalsIgnoreCase(sessionId);
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    // Size limit: the backend is public and keeps up to 500 sessions in memory,
    // and the key text must fit on the block's face.
    private boolean keyValid(String key) {
        return key != null && key.matches("[a-zA-Z]{1," + InvalidKeyException.MAX_LENGTH + "}");
    }

    private boolean valueValid(String value){
        return value != null && value.matches("[0-9]{1," + InvalidValueException.MAX_LENGTH + "}");
    }

    public CacheStateDTO get(String sessionId, String key) {
        if(!keyValid(key)){
            throw new InvalidKeyException();}

        LRUcache cache = cacheFor(sessionId);
        synchronized (cache) {
            String value = cache.get(key);
            String operation = value != null ? "GET HIT" : "GET MISS";
            return buildState(cache, operation, null);
        }
    }

    public CacheStateDTO put(String sessionId, String key, String value){
        if(!keyValid(key)){
        throw new InvalidKeyException();}

        if(!valueValid(value)){
            throw new InvalidValueException();}

        LRUcache cache = cacheFor(sessionId);
        synchronized (cache) {
            String evicted = cache.put(key, value);
            return buildState(cache, "PUT", evicted);
        }
    }

    public CacheStateDTO delete(String sessionId, String key) {
        if(!keyValid(key)){
            throw new InvalidKeyException();
        }
        LRUcache cache = cacheFor(sessionId);
        synchronized (cache) {
            boolean removed = cache.delete(key);
            String operation = removed ? "DELETE" : "KEY NOT FOUND";
            return buildState(cache, operation, null);
        }
    }

    public CacheStateDTO clear(String sessionId){
        LRUcache cache = cacheFor(sessionId);
        synchronized (cache) {
            cache.clear();
            return buildState(cache, "CLEAR", null);
        }
    }

    public CacheStateDTO getState (String sessionId) {
        LRUcache cache = cacheFor(sessionId);
        synchronized (cache) {
            return buildState(cache, "STATE", null);
        }
    }

    private CacheStateDTO buildState(LRUcache cache, String operation, String evicted){
        List<String[]> raw = cache.getState();
        List<CacheEntryDTO> items = new ArrayList<>();

        for (int i = 0; i < raw.size(); i++) {
            items.add(new CacheEntryDTO(raw.get(i)[0], raw.get(i)[1], i));
        }
        return new CacheStateDTO(items, cache.size(), cache.capacity(), evicted, operation);
    }
}
