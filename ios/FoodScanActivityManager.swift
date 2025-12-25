import Foundation
import ActivityKit
import React

@objc(FoodScanActivityManager)
class FoodScanActivityManager: NSObject {
    private var currentActivity: Activity<FoodScanActivityAttributes>?
    
    @objc static func requiresMainQueueSetup() -> Bool {
        return true
    }
    
    // Запуск Live Activity
    @objc func startActivity(_ callback: @escaping RCTResponseSenderBlock) {
        if #available(iOS 16.2, *) {
            let attributes = FoodScanActivityAttributes(appName: "Calify")
            let initialState = FoodScanActivityAttributes.ContentState(
                message: "Нажмите для сканирования",
                timestamp: Date()
            )
            
            do {
                let activity = try Activity<FoodScanActivityAttributes>.request(
                    attributes: attributes,
                    content: .init(state: initialState, staleDate: nil),
                    pushType: nil
                )
                self.currentActivity = activity
                callback([NSNull(), ["success": true, "activityId": activity.id]])
            } catch {
                callback([["error": error.localizedDescription], NSNull()])
            }
        } else {
            callback([["error": "Live Activities require iOS 16.2 or later"], NSNull()])
        }
    }
    
    // Обновление Live Activity
    @objc func updateActivity(_ message: String, callback: @escaping RCTResponseSenderBlock) {
        if #available(iOS 16.2, *) {
            guard let activity = currentActivity else {
                callback([["error": "No active activity"], NSNull()])
                return
            }
            
            let updatedState = FoodScanActivityAttributes.ContentState(
                message: message,
                timestamp: Date()
            )
            
            Task {
                await activity.update(
                    ActivityContent<FoodScanActivityAttributes.ContentState>(
                        state: updatedState,
                        staleDate: nil
                    )
                )
                callback([NSNull(), ["success": true]])
            }
        } else {
            callback([["error": "Live Activities require iOS 16.2 or later"], NSNull()])
        }
    }
    
    // Остановка Live Activity
    @objc func stopActivity(_ callback: @escaping RCTResponseSenderBlock) {
        if #available(iOS 16.2, *) {
            guard let activity = currentActivity else {
                callback([["error": "No active activity"], NSNull()])
                return
            }
            
            Task {
                await activity.end(
                    ActivityContent(
                        state: activity.content.state,
                        staleDate: Date()
                    ),
                    dismissalPolicy: .immediate
                )
                self.currentActivity = nil
                callback([NSNull(), ["success": true]])
            }
        } else {
            callback([["error": "Live Activities require iOS 16.2 or later"], NSNull()])
        }
    }
    
    // Проверка доступности Live Activities
    @objc func areActivitiesEnabled(_ callback: @escaping RCTResponseSenderBlock) {
        if #available(iOS 16.2, *) {
            let enabled = ActivityAuthorizationInfo().areActivitiesEnabled
            callback([NSNull(), ["enabled": enabled]])
        } else {
            callback([NSNull(), ["enabled": false]])
        }
    }
}

