package LRUcache.project.exceptions;

public class InvalidKeyException extends RuntimeException {

    public InvalidKeyException () { super("Somente letras!");
    }

    public InvalidKeyException(String message) {super(message);
    }

}
