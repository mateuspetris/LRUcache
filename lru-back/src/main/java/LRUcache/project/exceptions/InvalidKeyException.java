package LRUcache.project.exceptions;

public class InvalidKeyException extends RuntimeException {

    public static final int MAX_LENGTH = 12;

    public InvalidKeyException () { super("Somente letras, até " + MAX_LENGTH + ".");
    }

    public InvalidKeyException(String message) {super(message);
    }

}
