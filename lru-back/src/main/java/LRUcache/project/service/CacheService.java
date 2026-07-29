package LRUcache.project.service;

import LRUcache.project.core.LRUcache;
import LRUcache.project.dto.CacheEntryDTO;
import LRUcache.project.dto.CacheStateDTO;
import LRUcache.project.exceptions.InvalidKeyException;
import LRUcache.project.exceptions.InvalidValueException;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;


@Service
public class CacheService {

    private final LRUcache cache;

    public CacheService(){
        this.cache = new LRUcache(5);
    }

    public CacheStateDTO get(String key) {
        String value = cache.get(key);
        String operation = value != null ? "GET HIT" : "GET MISS";
        return buildState(operation, null);
    }

    private Boolean keyValid(String key) {
        return key.matches("[a-zA-Z]+");
    }

    private boolean valueValid(String value){
        return value.matches("[0-9]+");
    }

    public CacheStateDTO put(String key, String value){
        System.out.println(key);
        if(!keyValid(key)){
        throw new InvalidKeyException();}

        if(!valueValid(value)){
            throw new InvalidValueException();}

        String evicted = cache.put(key, value);
        return buildState("PUT", evicted);
    }

    public CacheStateDTO delete(String key) {
        boolean removed = cache.delete(key);
        String operation = removed ? "DELETE" : "KEY NOT FOUND";
        return buildState(operation, null);
    }

    public CacheStateDTO clear(){
        cache.clear();
        return buildState("CLEAR", null);
    }

    public CacheStateDTO getState () {
        return buildState("STATE", null);
    }

    private CacheStateDTO buildState(String operation, String evicted){
        List<String[]> raw = cache.getState();
        List<CacheEntryDTO> items = new ArrayList<>();

        for (int i = 0; i < raw.size(); i++) {
            items.add(new CacheEntryDTO(raw.get(i)[0], raw.get(i)[1], i));
        }
        return new CacheStateDTO(items, cache.size(), cache.capacity(), evicted, operation);
    }
}
