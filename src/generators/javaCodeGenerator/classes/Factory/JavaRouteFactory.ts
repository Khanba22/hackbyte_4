import { CodeDataInterface } from '@/interfaces/codeGeneratorInterfaces/CodeDataInterface';
import CodeFactory from './CodeFactory';

/**
 * Route factory for Java/Spring Boot.
 *
 * Spring Boot handles routing via annotations (@GetMapping, @PostMapping, etc.)
 * on controller classes, so there is no separate route registration file.
 *
 * This factory exists to satisfy the FactoryProviderInterface contract.
 * It generates no files.
 */
class JavaRouteFactory extends CodeFactory {
  generateCode(): CodeDataInterface[] {
    // Spring Boot uses annotation-based routing — no route files needed.
    return [];
  }
}

export default JavaRouteFactory;
