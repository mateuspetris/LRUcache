package LRUcache.project.exceptions;

public class InvalidSessionException extends RuntimeException {

    public InvalidSessionException () { super("Sessão inválida.");
    }

    public InvalidSessionException (String message) {super(message);
    }
}
