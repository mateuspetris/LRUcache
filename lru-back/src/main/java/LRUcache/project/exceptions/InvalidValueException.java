package LRUcache.project.exceptions;

public class InvalidValueException extends RuntimeException {

    public InvalidValueException () { super("Somente Números 0-9.");
    }

    public InvalidValueException (String message) {super(message);
    }
}
