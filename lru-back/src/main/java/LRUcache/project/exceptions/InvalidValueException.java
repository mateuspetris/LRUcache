package LRUcache.project.exceptions;

public class InvalidValueException extends RuntimeException {

    public static final int MAX_LENGTH = 9;

    public InvalidValueException () { super("Somente números 0-9, até " + MAX_LENGTH + " dígitos.");
    }

    public InvalidValueException (String message) {super(message);
    }
}
