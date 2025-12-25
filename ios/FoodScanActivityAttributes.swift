import Foundation
import ActivityKit

// Структура данных для Live Activity
struct FoodScanActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        // Текст для отображения
        var message: String
        // Время последнего обновления
        var timestamp: Date
    }
    
    // Статические атрибуты, не изменяемые после создания
    var appName: String
}

